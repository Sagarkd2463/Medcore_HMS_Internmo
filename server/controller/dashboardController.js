import { getDashboardService } from "../services/dashboardService.js";

export const getDashboard = async (req, res) => {
  const dashboard = await getDashboardService({
    hospitalId: req.hospitalId,

    userId: req.user._id,

    role: req.user.role,

    query: req.validatedQuery,
  });

  res.status(200).json({
    success: true,
    message: "Dashboard fetched successfully",
    data: dashboard,
  });
};
