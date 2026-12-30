import * as XLSX from "xlsx";
import type { Employee } from "@/lib/types";
import { nineBoxLabel } from "@/lib/talent-rules";

export function exportEmployeesXlsx(employees: Employee[], filenameStem = "talent-iq-export") {
  const rows = employees.map((e) => ({
    "Employee ID": e.emp_id,
    Name: e.name,
    Email: e.email ?? "",
    "Job Title": e.job_title ?? "",
    Level: e.level ?? "",
    Department: e.department,
    "Sub-Vertical": e.sub_vertical ?? "",
    Manager: e.manager_email,
    "Roll-up Manager": e.rollup_manager_email ?? "",
    "Function Head": e.function_head_email ?? "",
    "Annual Rating": e.annual_rating,
    "Potential Rating": e.potential_rating,
    "9-Box": nineBoxLabel(e),
    "Attrition Risk": e.attrition_risk,
    "RAG Status": e.rag_status,
    Active: e.active ? "Yes" : "No",
    "Joining Date": e.joining_date,
    "Succession Notes": e.succession_notes ?? "",
    "Future Career Path": e.future_career_path ?? "",
    "HRBP Insights": e.hrbp_insights ?? "",
    "Talent Segment": e.talent_segment ?? "",
    "Retention Risk Band": e.retention_risk_band ?? "",
    "Flight Risk Drivers": (e.flight_risk_drivers ?? []).join("; "),
    "Leadership Readiness": e.leadership_readiness ?? "",
    "AI Readiness Band": e.ai_readiness_band ?? "",
    "AI Readiness Score": e.ai_readiness_score ?? "",
    "AI Recommended Actions": (e.ai_recommended_actions ?? []).join("; "),
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Team");
  const date = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${filenameStem}-${date}.xlsx`);
}
