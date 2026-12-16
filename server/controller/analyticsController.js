import { getAnalyticsService } from "../services/analyticsService.js";

export const getAnalytics = async (req, res) => {
  const analytics = await getAnalyticsService({
    hospitalId: req.hospitalId,

    type: req.params.type,

    query: req.validatedQuery,
  });

  res.status(200).json({
    success: true,
    message: "Analytics fetched successfully",
    data: analytics,
  });
};
