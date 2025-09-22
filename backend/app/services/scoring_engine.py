"""
Performance scoring engine with explainable rule-based calculations.
"""
import re
from typing import Dict, Any, List, Optional, Tuple
from datetime import date
import structlog

from app.core.config import settings

logger = structlog.get_logger()

# Keyword dictionaries for remark analysis
POSITIVE_KEYWORDS = {
    "excellent": 10,
    "outstanding": 10,
    "exceptional": 9,
    "great": 8,
    "good": 7,
    "satisfactory": 6,
    "adequate": 5,
    "improved": 7,
    "proactive": 8,
    "reliable": 7,
    "dedicated": 7,
    "innovative": 8,
    "leadership": 8,
    "mentoring": 7,
    "collaborative": 6,
    "efficient": 7,
    "quality": 7,
    "exceeded": 9,
    "achieved": 6,
    "successful": 7,
    "timely": 6,
    "professional": 6
}

NEGATIVE_KEYWORDS = {
    "poor": -8,
    "bad": -7,
    "terrible": -10,
    "awful": -9,
    "unacceptable": -10,
    "disappointing": -6,
    "below": -5,
    "missed": -6,
    "failed": -8,
    "late": -5,
    "delayed": -5,
    "absent": -6,
    "unreliable": -7,
    "unprofessional": -8,
    "careless": -6,
    "sloppy": -7,
    "incomplete": -5,
    "inadequate": -6,
    "struggling": -5,
    "issues": -4,
    "problems": -4,
    "complaints": -6,
    "warning": -7,
    "disciplinary": -8,
    "violation": -9,
    "misconduct": -10
}

# Role-based expected deliverables (baseline expectations)
ROLE_BASELINES = {
    "senior developer": {"deliverables_multiplier": 1.2, "quality_expectation": 0.95},
    "developer": {"deliverables_multiplier": 1.0, "quality_expectation": 0.90},
    "junior developer": {"deliverables_multiplier": 0.8, "quality_expectation": 0.85},
    "product manager": {"deliverables_multiplier": 1.1, "quality_expectation": 0.92},
    "qa engineer": {"deliverables_multiplier": 1.0, "quality_expectation": 0.98},
    "devops engineer": {"deliverables_multiplier": 1.0, "quality_expectation": 0.95},
    "ux designer": {"deliverables_multiplier": 0.9, "quality_expectation": 0.90},
    "sales manager": {"deliverables_multiplier": 1.3, "quality_expectation": 0.88},
    "hr specialist": {"deliverables_multiplier": 0.9, "quality_expectation": 0.92},
    "finance analyst": {"deliverables_multiplier": 1.0, "quality_expectation": 0.95},
    "marketing specialist": {"deliverables_multiplier": 1.0, "quality_expectation": 0.87}
}


class ScoringEngine:
    """Rule-based performance scoring engine with full explainability."""
    
    def __init__(self, config: Optional[Dict[str, Any]] = None):
        """
        Initialize scoring engine with configuration.
        
        Args:
            config: Optional configuration dict with weights and thresholds
        """
        self.config = config or self._get_default_config()
        self.explanation = {}
    
    def _get_default_config(self) -> Dict[str, Any]:
        """Get default scoring configuration."""
        return {
            "weights": {
                "attendance": settings.default_attendance_weight,
                "punctuality": settings.default_punctuality_weight,
                "output": settings.default_output_weight,
                "quality": settings.default_quality_weight,
                "behavior": settings.default_behavior_weight,
                "cost": settings.default_cost_weight
            },
            "thresholds": {
                "attendance_excellent": 0.95,
                "attendance_good": 0.90,
                "attendance_poor": 0.80,
                "punctuality_late_threshold": 3,
                "output_excellent": 1.10,
                "output_good": 1.00,
                "output_poor": 0.80,
                "quality_max_issues": 2,
                "behavior_neutral_threshold": 0,
                "cost_efficiency_threshold": 1.0
            }
        }
    
    def compute_performance_score(self, performance_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Compute comprehensive performance score with explanation.
        
        Args:
            performance_data: Dictionary containing all performance metrics
            
        Returns:
            Dictionary with individual scores, overall index, and explanation
        """
        self.explanation = {
            "summary": "",
            "component_details": {},
            "matched_keywords": {},
            "role_adjustments": {},
            "calculation_steps": []
        }
        
        # Extract role for baseline adjustments
        role = performance_data.get("role", "").lower()
        role_baseline = ROLE_BASELINES.get(role, ROLE_BASELINES["developer"])
        
        # Calculate individual component scores
        attendance_score = self._calculate_attendance_score(performance_data)
        punctuality_score = self._calculate_punctuality_score(performance_data)
        output_score = self._calculate_output_score(performance_data, role_baseline)
        quality_score = self._calculate_quality_score(performance_data, role_baseline)
        behavior_score = self._calculate_behavior_score(performance_data)
        cost_score = self._calculate_cost_score(performance_data)
        
        # Calculate weighted overall score
        weights = self.config["weights"]
        performance_index = (
            attendance_score * weights["attendance"] +
            punctuality_score * weights["punctuality"] +
            output_score * weights["output"] +
            quality_score * weights["quality"] +
            behavior_score * weights["behavior"] +
            cost_score * weights["cost"]
        )
        
        # Generate summary explanation
        self._generate_summary_explanation(performance_index, performance_data)
        
        return {
            "attendance_score": round(attendance_score, 2),
            "punctuality_score": round(punctuality_score, 2),
            "output_score": round(output_score, 2),
            "quality_score": round(quality_score, 2),
            "behavior_score": round(behavior_score, 2),
            "cost_score": round(cost_score, 2),
            "performance_index": round(performance_index, 2),
            "explanation": self.explanation
        }
    
    def _calculate_attendance_score(self, data: Dict[str, Any]) -> float:
        """Calculate attendance score (0-100)."""
        work_days_expected = data.get("work_days_expected", 22)
        attendance_days_present = data.get("attendance_days_present", 0)
        leaves_approved = data.get("leaves_approved", 0)
        absence_unexcused = data.get("absence_unexcused", 0)
        
        # Adjust expected days for approved leaves
        adjusted_expected = work_days_expected - leaves_approved
        
        if adjusted_expected <= 0:
            attendance_rate = 1.0
        else:
            attendance_rate = attendance_days_present / adjusted_expected
        
        # Calculate base score
        thresholds = self.config["thresholds"]
        if attendance_rate >= thresholds["attendance_excellent"]:
            base_score = 100
            level = "excellent"
        elif attendance_rate >= thresholds["attendance_good"]:
            base_score = 85
            level = "good"
        elif attendance_rate >= thresholds["attendance_poor"]:
            base_score = 70
            level = "average"
        else:
            base_score = max(0, attendance_rate * 70)
            level = "poor"
        
        # Penalty for unexcused absences
        unexcused_penalty = absence_unexcused * 5
        final_score = max(0, base_score - unexcused_penalty)
        
        self.explanation["component_details"]["attendance"] = {
            "attendance_rate": round(attendance_rate, 3),
            "adjusted_expected_days": adjusted_expected,
            "present_days": attendance_days_present,
            "approved_leaves": leaves_approved,
            "unexcused_absences": absence_unexcused,
            "base_score": base_score,
            "unexcused_penalty": unexcused_penalty,
            "final_score": final_score,
            "level": level
        }
        
        return final_score
    
    def _calculate_punctuality_score(self, data: Dict[str, Any]) -> float:
        """Calculate punctuality score (0-100)."""
        late_count = data.get("late_count", 0)
        work_days_expected = data.get("work_days_expected", 22)
        
        # Calculate late rate
        late_rate = late_count / work_days_expected if work_days_expected > 0 else 0
        
        # Score based on late incidents
        threshold = self.config["thresholds"]["punctuality_late_threshold"]
        
        if late_count == 0:
            score = 100
            level = "excellent"
        elif late_count <= threshold:
            score = max(70, 100 - (late_count * 10))
            level = "good"
        elif late_count <= threshold * 2:
            score = max(40, 70 - ((late_count - threshold) * 15))
            level = "average"
        else:
            score = max(0, 40 - ((late_count - threshold * 2) * 10))
            level = "poor"
        
        self.explanation["component_details"]["punctuality"] = {
            "late_count": late_count,
            "late_rate": round(late_rate, 3),
            "threshold": threshold,
            "score": score,
            "level": level
        }
        
        return score
    
    def _calculate_output_score(self, data: Dict[str, Any], role_baseline: Dict[str, Any]) -> float:
        """Calculate output/deliverables score (0-100)."""
        deliverables_completed = data.get("project_deliverables_completed", 0)
        expected_deliverables = data.get("expected_deliverables", 1)
        
        # Adjust expectations based on role
        role_multiplier = role_baseline["deliverables_multiplier"]
        adjusted_expected = expected_deliverables * role_multiplier
        
        # Calculate completion rate
        completion_rate = deliverables_completed / adjusted_expected if adjusted_expected > 0 else 0
        
        # Score based on completion rate
        thresholds = self.config["thresholds"]
        if completion_rate >= thresholds["output_excellent"]:
            score = min(100, 85 + (completion_rate - 1.0) * 30)
            level = "excellent"
        elif completion_rate >= thresholds["output_good"]:
            score = 85
            level = "good"
        elif completion_rate >= thresholds["output_poor"]:
            score = max(50, 85 * completion_rate)
            level = "average"
        else:
            score = max(0, 50 * completion_rate)
            level = "poor"
        
        self.explanation["component_details"]["output"] = {
            "deliverables_completed": deliverables_completed,
            "expected_deliverables": expected_deliverables,
            "role_multiplier": role_multiplier,
            "adjusted_expected": adjusted_expected,
            "completion_rate": round(completion_rate, 3),
            "score": score,
            "level": level
        }
        
        self.explanation["role_adjustments"]["output"] = {
            "role_multiplier": role_multiplier,
            "original_expected": expected_deliverables,
            "adjusted_expected": adjusted_expected
        }
        
        return score
    
    def _calculate_quality_score(self, data: Dict[str, Any], role_baseline: Dict[str, Any]) -> float:
        """Calculate quality score (0-100)."""
        quality_issues = data.get("quality_issues", 0)
        customer_complaints = data.get("customer_complaints", 0)
        deliverables_completed = data.get("project_deliverables_completed", 1)
        
        # Calculate quality metrics
        quality_issue_rate = quality_issues / deliverables_completed if deliverables_completed > 0 else 0
        role_quality_expectation = role_baseline["quality_expectation"]
        
        # Base score calculation
        max_issues_threshold = self.config["thresholds"]["quality_max_issues"]
        
        if quality_issues == 0 and customer_complaints == 0:
            base_score = 100
            level = "excellent"
        elif quality_issues <= max_issues_threshold and customer_complaints == 0:
            base_score = max(70, 100 - (quality_issues * 15))
            level = "good"
        elif quality_issues <= max_issues_threshold * 2:
            base_score = max(40, 70 - ((quality_issues - max_issues_threshold) * 20))
            level = "average"
        else:
            base_score = max(0, 40 - ((quality_issues - max_issues_threshold * 2) * 15))
            level = "poor"
        
        # Customer complaint penalty
        complaint_penalty = customer_complaints * 20
        
        # Role-based adjustment
        role_adjustment = (role_quality_expectation - 0.90) * 20  # Baseline is 0.90
        
        final_score = max(0, min(100, base_score - complaint_penalty + role_adjustment))
        
        self.explanation["component_details"]["quality"] = {
            "quality_issues": quality_issues,
            "customer_complaints": customer_complaints,
            "quality_issue_rate": round(quality_issue_rate, 3),
            "base_score": base_score,
            "complaint_penalty": complaint_penalty,
            "role_adjustment": role_adjustment,
            "final_score": final_score,
            "level": level
        }
        
        return final_score
    
    def _calculate_behavior_score(self, data: Dict[str, Any]) -> float:
        """Calculate behavior score based on remarks analysis (0-100)."""
        manager_remarks = data.get("manager_remarks", "")
        disciplinary_remarks = data.get("disciplinary_remarks", "")
        
        # Analyze manager remarks
        manager_score, manager_keywords = self._analyze_text_sentiment(manager_remarks)
        
        # Analyze disciplinary remarks (more heavily weighted)
        disciplinary_score, disciplinary_keywords = self._analyze_text_sentiment(disciplinary_remarks)
        disciplinary_score *= 2  # Double weight for disciplinary issues
        
        # Combine scores
        total_sentiment = manager_score + disciplinary_score
        
        # Convert to 0-100 scale
        base_score = 75  # Neutral baseline
        
        if total_sentiment > 10:
            final_score = min(100, base_score + (total_sentiment - 10) * 2)
            level = "excellent"
        elif total_sentiment > 0:
            final_score = min(95, base_score + total_sentiment)
            level = "good"
        elif total_sentiment >= -5:
            final_score = max(50, base_score + total_sentiment * 2)
            level = "average"
        else:
            final_score = max(0, base_score + total_sentiment * 3)
            level = "poor"
        
        # Store matched keywords for explanation
        all_keywords = {**manager_keywords, **disciplinary_keywords}
        self.explanation["matched_keywords"] = all_keywords
        
        self.explanation["component_details"]["behavior"] = {
            "manager_sentiment_score": manager_score,
            "disciplinary_sentiment_score": disciplinary_score // 2,  # Show original weight
            "total_sentiment": total_sentiment,
            "base_score": base_score,
            "final_score": final_score,
            "level": level,
            "keywords_found": len(all_keywords)
        }
        
        return final_score
    
    def _calculate_cost_score(self, data: Dict[str, Any]) -> float:
        """Calculate cost efficiency score (0-100)."""
        revenue_generated = data.get("revenue_generated", 0)
        salary = data.get("salary", 1)
        overtime_hours = data.get("overtime_hours", 0)
        
        # Calculate cost efficiency ratio
        # Assume overtime costs 1.5x regular hourly rate
        monthly_hours = 160  # Approximate monthly working hours
        hourly_rate = salary / monthly_hours if monthly_hours > 0 else 0
        overtime_cost = overtime_hours * hourly_rate * 1.5
        total_cost = salary + overtime_cost
        
        cost_efficiency = revenue_generated / total_cost if total_cost > 0 else 0
        
        # Score based on efficiency
        threshold = self.config["thresholds"]["cost_efficiency_threshold"]
        
        if cost_efficiency >= threshold * 3:
            score = 100
            level = "excellent"
        elif cost_efficiency >= threshold * 2:
            score = 90
            level = "good"
        elif cost_efficiency >= threshold:
            score = 75
            level = "average"
        elif cost_efficiency >= threshold * 0.5:
            score = 50
            level = "below_average"
        else:
            score = max(0, cost_efficiency / threshold * 50)
            level = "poor"
        
        self.explanation["component_details"]["cost"] = {
            "revenue_generated": revenue_generated,
            "salary": salary,
            "overtime_hours": overtime_hours,
            "overtime_cost": round(overtime_cost, 2),
            "total_cost": round(total_cost, 2),
            "cost_efficiency_ratio": round(cost_efficiency, 3),
            "threshold": threshold,
            "score": score,
            "level": level
        }
        
        return score
    
    def _analyze_text_sentiment(self, text: str) -> Tuple[float, Dict[str, float]]:
        """
        Analyze text sentiment using keyword matching.
        
        Args:
            text: Text to analyze
            
        Returns:
            Tuple of (sentiment_score, matched_keywords_dict)
        """
        if not text or text.strip() == "":
            return 0.0, {}
        
        text_lower = text.lower()
        matched_keywords = {}
        total_score = 0.0
        
        # Check positive keywords
        for keyword, score in POSITIVE_KEYWORDS.items():
            if keyword in text_lower:
                matched_keywords[keyword] = score
                total_score += score
        
        # Check negative keywords
        for keyword, score in NEGATIVE_KEYWORDS.items():
            if keyword in text_lower:
                matched_keywords[keyword] = score
                total_score += score
        
        return total_score, matched_keywords
    
    def _generate_summary_explanation(self, performance_index: float, data: Dict[str, Any]):
        """Generate human-readable summary explanation."""
        if performance_index >= 90:
            performance_level = "Excellent"
            summary_base = "Outstanding performance across all metrics."
        elif performance_index >= 75:
            performance_level = "Good"
            summary_base = "Strong performance with room for minor improvements."
        elif performance_index >= 60:
            performance_level = "Average"
            summary_base = "Satisfactory performance meeting basic expectations."
        elif performance_index >= 40:
            performance_level = "Below Average"
            summary_base = "Performance below expectations requiring attention."
        else:
            performance_level = "Poor"
            summary_base = "Significant performance issues requiring immediate intervention."
        
        # Add specific insights
        insights = []
        
        # Attendance insights
        attendance_details = self.explanation["component_details"]["attendance"]
        if attendance_details["level"] == "excellent":
            insights.append("Excellent attendance record")
        elif attendance_details["unexcused_absences"] > 0:
            insights.append(f"{attendance_details['unexcused_absences']} unexcused absences impacting score")
        
        # Output insights
        output_details = self.explanation["component_details"]["output"]
        if output_details["completion_rate"] > 1.1:
            insights.append("Exceeded deliverable expectations")
        elif output_details["completion_rate"] < 0.8:
            insights.append("Below expected deliverable completion rate")
        
        # Quality insights
        quality_details = self.explanation["component_details"]["quality"]
        if quality_details["customer_complaints"] > 0:
            insights.append(f"{quality_details['customer_complaints']} customer complaints")
        
        # Behavior insights
        if self.explanation["matched_keywords"]:
            positive_count = sum(1 for score in self.explanation["matched_keywords"].values() if score > 0)
            negative_count = sum(1 for score in self.explanation["matched_keywords"].values() if score < 0)
            if positive_count > negative_count:
                insights.append("Positive feedback in manager remarks")
            elif negative_count > 0:
                insights.append("Areas of concern noted in remarks")
        
        summary = f"{performance_level} performance ({performance_index:.1f}/100). {summary_base}"
        if insights:
            summary += f" Key factors: {', '.join(insights)}."
        
        self.explanation["summary"] = summary
        self.explanation["performance_level"] = performance_level
