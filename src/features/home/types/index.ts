export interface DashboardResponse {
    month: number;
    year: number;
    total_expense: number;
    total_income: number;
    total_investment: number;
    settlement_paid: number;
    settlement_received: number;
    settlement_difference: number;
    net_balance?: number;
    total_loan?: number;
}
