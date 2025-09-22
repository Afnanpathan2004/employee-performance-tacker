"""
PDF report generation service.
"""
from typing import List
from datetime import datetime
import io
from weasyprint import HTML, CSS
from jinja2 import Template
import structlog
import base64

from app.models.employee import Employee
from app.models.performance import PerformanceRecord, PerformanceScore
from sqlalchemy.orm import Session

logger = structlog.get_logger()

# HTML template for employee performance report
EMPLOYEE_REPORT_TEMPLATE = """
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Employee Performance Report - {{ employee.name }}</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            color: #333;
            line-height: 1.6;
        }
        .header {
            text-align: center;
            border-bottom: 3px solid #0066cc;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .company-logo {
            font-size: 24px;
            font-weight: bold;
            color: #0066cc;
            margin-bottom: 10px;
        }
        .report-title {
            font-size: 28px;
            color: #333;
            margin: 10px 0;
        }
        .employee-info {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
        }
        .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
        }
        .info-item {
            display: flex;
            justify-content: space-between;
        }
        .info-label {
            font-weight: bold;
            color: #555;
        }
        .performance-summary {
            margin-bottom: 30px;
        }
        .score-card {
            background: white;
            border: 1px solid #ddd;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .score-header {
            font-size: 18px;
            font-weight: bold;
            color: #0066cc;
            margin-bottom: 15px;
            border-bottom: 1px solid #eee;
            padding-bottom: 10px;
        }
        .score-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 15px;
            margin-bottom: 15px;
        }
        .score-item {
            text-align: center;
            padding: 10px;
            background: #f8f9fa;
            border-radius: 4px;
        }
        .score-value {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .score-excellent { color: #28a745; }
        .score-good { color: #17a2b8; }
        .score-average { color: #ffc107; }
        .score-poor { color: #fd7e14; }
        .score-critical { color: #dc3545; }
        .explanation {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 4px;
            margin-top: 15px;
        }
        .explanation h4 {
            margin-top: 0;
            color: #555;
        }
        .raw-data {
            margin-top: 20px;
        }
        .data-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
        }
        .data-table th,
        .data-table td {
            padding: 8px 12px;
            text-align: left;
            border-bottom: 1px solid #ddd;
        }
        .data-table th {
            background: #f8f9fa;
            font-weight: bold;
            color: #555;
        }
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            font-size: 12px;
            color: #666;
            text-align: center;
        }
        .legal-notice {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 4px;
            padding: 15px;
            margin: 20px 0;
            font-size: 14px;
        }
        .legal-notice strong {
            color: #856404;
        }
        @media print {
            .score-card {
                page-break-inside: avoid;
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="company-logo">Tata Motors</div>
        <h1 class="report-title">Employee Performance Report</h1>
        <p>Generated on {{ generated_at.strftime('%B %d, %Y at %I:%M %p') }}</p>
    </div>

    <div class="employee-info">
        <h2>Employee Information</h2>
        <div class="info-grid">
            <div class="info-item">
                <span class="info-label">Employee ID:</span>
                <span>{{ employee.employee_id }}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Name:</span>
                <span>{{ employee.name }}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Role:</span>
                <span>{{ employee.role }}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Department:</span>
                <span>{{ employee.department }}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Hire Date:</span>
                <span>{{ employee.hire_date.strftime('%B %d, %Y') }}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Cost Center:</span>
                <span>{{ employee.cost_center }}</span>
            </div>
        </div>
    </div>

    <div class="legal-notice">
        <strong>Legal Notice:</strong> This report is generated by an advisory/analytical system. 
        HR and Legal approvals are required before any disciplinary action. The system is 
        configurable and human-in-the-loop is mandatory. Ensure compliance with Indian 
        labour law and Tata Motors internal policies before production rollout.
    </div>

    <div class="performance-summary">
        <h2>Performance Summary</h2>
        
        {% for record_data in performance_data %}
        <div class="score-card">
            <div class="score-header">
                Performance Period: {{ record_data.record.period.strftime('%B %Y') }}
            </div>
            
            {% if record_data.score %}
            <div class="score-grid">
                <div class="score-item">
                    <div class="score-value score-{{ get_score_class(record_data.score.attendance_score) }}">
                        {{ "%.1f"|format(record_data.score.attendance_score) }}
                    </div>
                    <div>Attendance</div>
                </div>
                <div class="score-item">
                    <div class="score-value score-{{ get_score_class(record_data.score.punctuality_score) }}">
                        {{ "%.1f"|format(record_data.score.punctuality_score) }}
                    </div>
                    <div>Punctuality</div>
                </div>
                <div class="score-item">
                    <div class="score-value score-{{ get_score_class(record_data.score.output_score) }}">
                        {{ "%.1f"|format(record_data.score.output_score) }}
                    </div>
                    <div>Output</div>
                </div>
                <div class="score-item">
                    <div class="score-value score-{{ get_score_class(record_data.score.quality_score) }}">
                        {{ "%.1f"|format(record_data.score.quality_score) }}
                    </div>
                    <div>Quality</div>
                </div>
                <div class="score-item">
                    <div class="score-value score-{{ get_score_class(record_data.score.behavior_score) }}">
                        {{ "%.1f"|format(record_data.score.behavior_score) }}
                    </div>
                    <div>Behavior</div>
                </div>
                <div class="score-item">
                    <div class="score-value score-{{ get_score_class(record_data.score.performance_index) }}">
                        {{ "%.1f"|format(record_data.score.performance_index) }}
                    </div>
                    <div><strong>Overall Index</strong></div>
                </div>
            </div>
            
            {% if record_data.score.explanation %}
            <div class="explanation">
                <h4>Score Explanation</h4>
                <p>{{ record_data.score.explanation.get('summary', 'Detailed scoring breakdown available.') }}</p>
            </div>
            {% endif %}
            {% endif %}
            
            <div class="raw-data">
                <h4>Raw Performance Data</h4>
                <table class="data-table">
                    <tr>
                        <th>Metric</th>
                        <th>Value</th>
                        <th>Metric</th>
                        <th>Value</th>
                    </tr>
                    <tr>
                        <td>Work Days Expected</td>
                        <td>{{ record_data.record.work_days_expected }}</td>
                        <td>Attendance Days</td>
                        <td>{{ record_data.record.attendance_days_present }}</td>
                    </tr>
                    <tr>
                        <td>Late Count</td>
                        <td>{{ record_data.record.late_count }}</td>
                        <td>Unexcused Absences</td>
                        <td>{{ record_data.record.absence_unexcused }}</td>
                    </tr>
                    <tr>
                        <td>Approved Leaves</td>
                        <td>{{ record_data.record.leaves_approved }}</td>
                        <td>Overtime Hours</td>
                        <td>{{ record_data.record.overtime_hours }}</td>
                    </tr>
                    <tr>
                        <td>Deliverables Completed</td>
                        <td>{{ record_data.record.project_deliverables_completed }}</td>
                        <td>Expected Deliverables</td>
                        <td>{{ record_data.record.expected_deliverables }}</td>
                    </tr>
                    <tr>
                        <td>Quality Issues</td>
                        <td>{{ record_data.record.quality_issues }}</td>
                        <td>Customer Complaints</td>
                        <td>{{ record_data.record.customer_complaints }}</td>
                    </tr>
                    <tr>
                        <td>Revenue Generated</td>
                        <td>₹{{ "{:,.2f}".format(record_data.record.revenue_generated) }}</td>
                        <td></td>
                        <td></td>
                    </tr>
                </table>
                
                {% if record_data.record.manager_remarks %}
                <div style="margin-top: 15px;">
                    <strong>Manager Remarks:</strong>
                    <p style="font-style: italic; margin: 5px 0;">{{ record_data.record.manager_remarks }}</p>
                </div>
                {% endif %}
                
                {% if record_data.record.disciplinary_remarks %}
                <div style="margin-top: 15px;">
                    <strong>Disciplinary Remarks:</strong>
                    <p style="font-style: italic; margin: 5px 0; color: #dc3545;">{{ record_data.record.disciplinary_remarks }}</p>
                </div>
                {% endif %}
            </div>
        </div>
        {% endfor %}
    </div>

    <div class="footer">
        <p>This report was generated automatically by the Employee Performance Monitoring Platform.</p>
        <p>For questions or concerns, please contact HR or your department manager.</p>
        <p><strong>Confidential:</strong> This document contains sensitive employee information and should be handled according to company data protection policies.</p>
    </div>
</body>
</html>
"""


class PDFService:
    """Service for generating PDF reports."""
    
    def __init__(self):
        self.template = Template(EMPLOYEE_REPORT_TEMPLATE)
    
    async def generate_employee_report(
        self, 
        employee: Employee, 
        performance_records: List[PerformanceRecord],
        db: Session
    ) -> bytes:
        """
        Generate PDF report for an employee.
        
        Args:
            employee: Employee model instance
            performance_records: List of performance records
            db: Database session
            
        Returns:
            PDF content as bytes
        """
        try:
            # Get performance scores for each record
            performance_data = []
            for record in performance_records:
                score = db.query(PerformanceScore).filter(
                    PerformanceScore.performance_record_id == record.id
                ).order_by(PerformanceScore.computed_at.desc()).first()
                
                performance_data.append({
                    'record': record,
                    'score': score
                })
            
            # Helper function for score classification
            def get_score_class(score):
                if score >= 90:
                    return 'excellent'
                elif score >= 75:
                    return 'good'
                elif score >= 60:
                    return 'average'
                elif score >= 40:
                    return 'poor'
                else:
                    return 'critical'
            
            # Render HTML template
            html_content = self.template.render(
                employee=employee,
                performance_data=performance_data,
                generated_at=datetime.utcnow(),
                get_score_class=get_score_class
            )
            
            # Generate PDF with proper configuration
            html_doc = HTML(string=html_content, base_url='.')
            pdf_bytes = html_doc.write_pdf(
                stylesheets=None,
                optimize_images=True,
                pdf_version='1.7',
                pdf_forms=False
            )
            
            logger.info(
                "PDF report generated",
                employee_id=employee.employee_id,
                records_count=len(performance_records),
                pdf_size=len(pdf_bytes)
            )
            
            return pdf_bytes
            
        except Exception as e:
            logger.error(
                "PDF generation failed",
                employee_id=employee.employee_id,
                error=str(e),
                exc_info=True
            )
            raise Exception(f"Failed to generate PDF report: {str(e)}")
    
    async def generate_department_report(
        self, 
        department: str, 
        employees: list,
        performance_records: list,
        db: Session
    ) -> bytes:
        """
        Generate PDF report for a department.
        
        Args:
            department: Department name
            employees: List of Employee model instances
            performance_records: List of performance records
            db: Database session
            
        Returns:
            PDF content as bytes
        """
        try:
            # Group performance records by employee
            employee_performance = {}
            for record in performance_records:
                if record.employee_id not in employee_performance:
                    employee_performance[record.employee_id] = []
                employee_performance[record.employee_id].append(record)
            
            # Get performance scores for each record
            department_data = []
            for employee in employees:
                emp_records = employee_performance.get(employee.employee_id, [])
                emp_data = {
                    'employee': employee,
                    'records': []
                }
                
                for record in emp_records:
                    score = db.query(PerformanceScore).filter(
                        PerformanceScore.performance_record_id == record.id
                    ).order_by(PerformanceScore.computed_at.desc()).first()
                    
                    emp_data['records'].append({
                        'record': record,
                        'score': score
                    })
                
                if emp_data['records']:  # Only include employees with data
                    department_data.append(emp_data)
            
            # Helper function for score classification
            def get_score_class(score):
                if score >= 90:
                    return 'excellent'
                elif score >= 75:
                    return 'good'
                elif score >= 60:
                    return 'average'
                elif score >= 40:
                    return 'poor'
                else:
                    return 'critical'
            
            # Calculate department averages
            total_scores = {
                'attendance': [], 'punctuality': [], 'output': [],
                'quality': [], 'behavior': [], 'performance_index': []
            }
            
            for emp_data in department_data:
                for record_data in emp_data['records']:
                    if record_data['score']:
                        score = record_data['score']
                        total_scores['attendance'].append(score.attendance_score)
                        total_scores['punctuality'].append(score.punctuality_score)
                        total_scores['output'].append(score.output_score)
                        total_scores['quality'].append(score.quality_score)
                        total_scores['behavior'].append(score.behavior_score)
                        total_scores['performance_index'].append(score.performance_index)
            
            dept_averages = {}
            for key, scores in total_scores.items():
                dept_averages[key] = sum(scores) / len(scores) if scores else 0
            
            # Create department report HTML
            html_content = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Department Performance Report - {department}</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            color: #333;
            line-height: 1.6;
        }}
        .header {{
            text-align: center;
            border-bottom: 3px solid #0066cc;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }}
        .company-logo {{
            font-size: 24px;
            font-weight: bold;
            color: #0066cc;
            margin-bottom: 10px;
        }}
        .report-title {{
            font-size: 28px;
            color: #333;
            margin: 10px 0;
        }}
        .dept-summary {{
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
        }}
        .summary-grid {{
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 15px;
            margin-top: 15px;
        }}
        .summary-item {{
            text-align: center;
            padding: 15px;
            background: white;
            border-radius: 4px;
            border: 1px solid #ddd;
        }}
        .summary-value {{
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 5px;
        }}
        .score-excellent {{ color: #28a745; }}
        .score-good {{ color: #17a2b8; }}
        .score-average {{ color: #ffc107; }}
        .score-poor {{ color: #fd7e14; }}
        .score-critical {{ color: #dc3545; }}
        .employee-section {{
            margin-bottom: 30px;
        }}
        .employee-card {{
            background: white;
            border: 1px solid #ddd;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 15px;
        }}
        .employee-header {{
            font-size: 16px;
            font-weight: bold;
            color: #0066cc;
            margin-bottom: 10px;
        }}
        .score-row {{
            display: grid;
            grid-template-columns: repeat(6, 1fr);
            gap: 10px;
            margin-bottom: 10px;
        }}
        .score-cell {{
            text-align: center;
            padding: 8px;
            background: #f8f9fa;
            border-radius: 4px;
            font-size: 14px;
        }}
        .legal-notice {{
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 4px;
            padding: 15px;
            margin: 20px 0;
            font-size: 14px;
        }}
    </style>
</head>
<body>
    <div class="header">
        <div class="company-logo">Tata Motors</div>
        <h1 class="report-title">Department Performance Report</h1>
        <h2>{department} Department</h2>
        <p>Generated on {datetime.utcnow().strftime('%B %d, %Y at %I:%M %p')}</p>
    </div>

    <div class="legal-notice">
        <strong>Legal Notice:</strong> This report is generated by an advisory/analytical system. 
        HR and Legal approvals are required before any disciplinary action. The system is 
        configurable and human-in-the-loop is mandatory. Ensure compliance with Indian 
        labour law and Tata Motors internal policies before production rollout.
    </div>

    <div class="dept-summary">
        <h2>Department Summary</h2>
        <p><strong>Total Employees:</strong> {len(employees)}</p>
        <p><strong>Employees with Performance Data:</strong> {len(department_data)}</p>
        
        <div class="summary-grid">
            <div class="summary-item">
                <div class="summary-value score-{get_score_class(dept_averages.get('attendance', 0))}">
                    {dept_averages.get('attendance', 0):.1f}
                </div>
                <div>Avg Attendance</div>
            </div>
            <div class="summary-item">
                <div class="summary-value score-{get_score_class(dept_averages.get('punctuality', 0))}">
                    {dept_averages.get('punctuality', 0):.1f}
                </div>
                <div>Avg Punctuality</div>
            </div>
            <div class="summary-item">
                <div class="summary-value score-{get_score_class(dept_averages.get('output', 0))}">
                    {dept_averages.get('output', 0):.1f}
                </div>
                <div>Avg Output</div>
            </div>
            <div class="summary-item">
                <div class="summary-value score-{get_score_class(dept_averages.get('quality', 0))}">
                    {dept_averages.get('quality', 0):.1f}
                </div>
                <div>Avg Quality</div>
            </div>
            <div class="summary-item">
                <div class="summary-value score-{get_score_class(dept_averages.get('behavior', 0))}">
                    {dept_averages.get('behavior', 0):.1f}
                </div>
                <div>Avg Behavior</div>
            </div>
            <div class="summary-item">
                <div class="summary-value score-{get_score_class(dept_averages.get('performance_index', 0))}">
                    {dept_averages.get('performance_index', 0):.1f}
                </div>
                <div>Avg Performance</div>
            </div>
        </div>
    </div>

    <div class="employee-section">
        <h2>Individual Employee Performance</h2>
        """
            
            # Add individual employee data
            for emp_data in department_data:
                employee = emp_data['employee']
                html_content += f"""
        <div class="employee-card">
            <div class="employee-header">
                {employee.name} ({employee.employee_id}) - {employee.role}
            </div>
            
            <div class="score-row">
                <div style="font-weight: bold; background: #e9ecef;">Metric</div>
                <div style="font-weight: bold; background: #e9ecef;">Attendance</div>
                <div style="font-weight: bold; background: #e9ecef;">Punctuality</div>
                <div style="font-weight: bold; background: #e9ecef;">Output</div>
                <div style="font-weight: bold; background: #e9ecef;">Quality</div>
                <div style="font-weight: bold; background: #e9ecef;">Behavior</div>
            </div>
                """
                
                for record_data in emp_data['records']:
                    period = record_data['record'].period.strftime('%Y-%m')
                    score = record_data['score']
                    
                    if score:
                        html_content += f"""
            <div class="score-row">
                <div class="score-cell" style="font-weight: bold;">{period}</div>
                <div class="score-cell score-{get_score_class(score.attendance_score)}">{score.attendance_score:.1f}</div>
                <div class="score-cell score-{get_score_class(score.punctuality_score)}">{score.punctuality_score:.1f}</div>
                <div class="score-cell score-{get_score_class(score.output_score)}">{score.output_score:.1f}</div>
                <div class="score-cell score-{get_score_class(score.quality_score)}">{score.quality_score:.1f}</div>
                <div class="score-cell score-{get_score_class(score.behavior_score)}">{score.behavior_score:.1f}</div>
            </div>
                        """
                
                html_content += "</div>"
            
            html_content += """
    </div>

    <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; text-align: center;">
        <p>This report was generated automatically by the Employee Performance Monitoring Platform.</p>
        <p>For questions or concerns, please contact HR or your department manager.</p>
        <p><strong>Confidential:</strong> This document contains sensitive employee information and should be handled according to company data protection policies.</p>
    </div>
</body>
</html>
            """
            
            # Generate PDF with proper configuration
            html_doc = HTML(string=html_content, base_url='.')
            pdf_bytes = html_doc.write_pdf(
                stylesheets=None,
                optimize_images=True,
                pdf_version='1.7',
                pdf_forms=False
            )
            
            logger.info(
                "Department PDF report generated",
                department=department,
                employees_count=len(employees),
                records_count=len(performance_records),
                pdf_size=len(pdf_bytes)
            )
            
            return pdf_bytes
            
        except Exception as e:
            logger.error(
                "Department PDF generation failed",
                department=department,
                error=str(e),
                exc_info=True
            )
            raise Exception(f"Failed to generate department PDF report: {str(e)}")
