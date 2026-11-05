from pydantic import BaseModel, ConfigDict


class DashboardVariationResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    activeStudents: float
    monthlyRevenue: float
    newLeads: float
    retentionRate: float


class DashboardRiskCountsResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    GREEN: int
    YELLOW: int
    RED: int


class DashboardSummaryResponse(BaseModel):
    """Field names match the frontend's DemoDashboard shape exactly
    (camelCase, unlike the rest of this snake_case API) so no adapter is
    needed on the client -- same convention as FinanceSummaryResponse."""

    model_config = ConfigDict(extra="forbid")

    activeStudents: int
    classesToday: int
    monthlyRevenue: int
    newLeads: int
    retentionRate: float
    variation: DashboardVariationResponse
    riskCounts: DashboardRiskCountsResponse
    revenueByDay: list[int]
