const mongoose = require("mongoose");

const PSFRecord = require("../models/PSFRecord");
const Branch = require("../models/Branch");
const TypeOfConcern = require("../models/TypeOfConcern");

const getServiceAdvisorConcernReport = async (req, res) => {
    try {
        const {
            branchId,
            fromDate,
            toDate,
            dateField = "billDate",
        } = req.query;

        // Validate date field
        if (!["billDate", "callDate"].includes(dateField)) {
            return res.status(400).json({
                message: "Invalid date field",
            });
        }

        // Get authorized branches
        let allowedBranchIds = [];

        if (req.user.role === "admin") {
            if (branchId && branchId !== "all") {
                if (!mongoose.Types.ObjectId.isValid(branchId)) {
                    return res.status(400).json({
                        message: "Invalid branch ID",
                    });
                }

                const branch = await Branch.findOne({
                    _id: branchId,
                    isActive: true,
                }).select("_id");

                if (!branch) {
                    return res.status(404).json({
                        message: "Branch not found",
                    });
                }

                allowedBranchIds = [branch._id];
            } else {
                const branches = await Branch.find({
                    isActive: true,
                }).select("_id");

                allowedBranchIds = branches.map((branch) => branch._id);
            }
        } else {
            allowedBranchIds = (req.user.branchIds || []).map(
                (branch) => branch._id || branch
            );

            if (branchId && branchId !== "all") {
                const authorized = allowedBranchIds.some(
                    (id) => String(id) === String(branchId)
                );

                if (!authorized) {
                    return res.status(403).json({
                        message: "You are not authorized for this branch",
                    });
                }

                allowedBranchIds = allowedBranchIds.filter(
                    (id) => String(id) === String(branchId)
                );
            }
        }

        if (!allowedBranchIds.length) {
            return res.json({
                branches: [],
                concerns: [],
                advisers: [],
                rows: [],
                adviserTotals: {},
                grandTotal: 0,
            });
        }

        // Build MongoDB filter
        const match = {
            branchId: { $in: allowedBranchIds },
            typeOfConcern: { $ne: null },
        };

        // Date range uses India Standard Time boundaries
        if (fromDate || toDate) {
            match[dateField] = {};

            if (fromDate) {
                const start = new Date(`${fromDate}T00:00:00+05:30`);

                if (Number.isNaN(start.getTime())) {
                    return res.status(400).json({
                        message: "Invalid from date",
                    });
                }

                match[dateField].$gte = start;
            }

            if (toDate) {
                const end = new Date(`${toDate}T00:00:00+05:30`);

                if (Number.isNaN(end.getTime())) {
                    return res.status(400).json({
                        message: "Invalid to date",
                    });
                }

                end.setTime(end.getTime() + 24 * 60 * 60 * 1000);
                match[dateField].$lt = end;
            }
        }

        
        // Fetch active concerns first
        const concerns = await TypeOfConcern.find({ isActive: true })
            .select("name")
            .sort({ name: 1 })
            .lean();

        const activeConcernIds = concerns.map((item) => item._id);

        const [aggregated, branches] = await Promise.all([
            PSFRecord.aggregate([
                {
                    $match: {
                        ...match,
                        typeOfConcern: { $in: activeConcernIds },
                    },
                },
                {
                    $group: {
                        _id: {
                            concern: "$typeOfConcern",
                            adviser: "$serviceAdvisorName",
                        },
                        count: { $sum: 1 },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        concernId: "$_id.concern",
                        adviser: {
                            $ifNull: [
                                {
                                    $cond: [
                                        {
                                            $eq: [
                                                { $trim: { input: "$_id.adviser" } },
                                                "",
                                            ],
                                        },
                                        "Unassigned",
                                        { $trim: { input: "$_id.adviser" } },
                                    ],
                                },
                                "Unassigned",
                            ],
                        },
                        count: 1,
                    },
                },
            ]),

            Branch.find({
                _id: { $in: allowedBranchIds },
            })
                .select("name code")
                .sort({ name: 1 })
                .lean(),
        ]);

        // Dynamic adviser columns
        const advisers = [
            ...new Set(aggregated.map((item) => item.adviser)),
        ].sort((a, b) => a.localeCompare(b));

        const countMap = new Map();

        aggregated.forEach((item) => {
            countMap.set(
                `${item.concernId}_${item.adviser}`,
                item.count
            );
        });

        const rows = concerns.map((concern) => {
            const adviserCounts = {};
            let total = 0;

            advisers.forEach((adviser) => {
                const count =
                    countMap.get(`${concern._id}_${adviser}`) || 0;

                adviserCounts[adviser] = count;
                total += count;
            });

            return {
                _id: concern._id,
                concern: concern.name,
                adviserCounts,
                total,
            };
        });

        // Adviser totals
        const adviserTotals = {};

        advisers.forEach((adviser) => {
            adviserTotals[adviser] = rows.reduce(
                (sum, row) => sum + row.adviserCounts[adviser],
                0
            );
        });

        const grandTotal = rows.reduce(
            (sum, row) => sum + row.total,
            0
        );

        return res.json({
            branches,
            concerns: concerns.map((item) => ({
                _id: item._id,
                name: item.name,
            })),
            advisers,
            rows,
            adviserTotals,
            grandTotal,
        });
    } catch (error) {
        console.error("Service adviser concern report error:", error);

        return res.status(500).json({
            message: "Failed to generate service adviser concern report",
        });
    }
};

module.exports = {
    getServiceAdvisorConcernReport,
};