import { getDashboardOverview } from "../services/dashboardService.js";

export async function getOverview(req, res) {
  const overview = await getDashboardOverview(req);
  res.status(200).json({ success: true, data: overview });
}
