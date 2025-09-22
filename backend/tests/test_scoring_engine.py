"""
Tests for the performance scoring engine.
"""
import pytest
from app.services.scoring_engine import ScoringEngine


class TestScoringEngine:
    """Test performance scoring engine functionality."""
    
    def test_scoring_engine_initialization(self):
        """Test scoring engine initialization with default config."""
        engine = ScoringEngine()
        
        assert engine.config is not None
        assert "weights" in engine.config
        assert "thresholds" in engine.config
        
        # Check weights sum to 1.0
        weights = engine.config["weights"]
        total_weight = sum(weights.values())
        assert abs(total_weight - 1.0) < 0.001
    
    def test_excellent_performance_scoring(self):
        """Test scoring for excellent performance."""
        engine = ScoringEngine()
        
        excellent_data = {
            "role": "Senior Developer",
            "salary": 85000,
            "work_days_expected": 22,
            "attendance_days_present": 22,
            "late_count": 0,
            "absence_unexcused": 0,
            "leaves_approved": 0,
            "project_deliverables_completed": 10,
            "expected_deliverables": 8,
            "quality_issues": 0,
            "manager_remarks": "Excellent technical skills and outstanding performance",
            "disciplinary_remarks": "",
            "overtime_hours": 5,
            "customer_complaints": 0,
            "revenue_generated": 500000
        }
        
        result = engine.compute_performance_score(excellent_data)
        
        assert result["performance_index"] >= 85
        assert result["attendance_score"] >= 95
        assert result["punctuality_score"] == 100
        assert result["output_score"] >= 90
        assert result["quality_score"] >= 95
        assert result["behavior_score"] >= 85
        assert "explanation" in result
        assert "summary" in result["explanation"]
    
    def test_poor_performance_scoring(self):
        """Test scoring for poor performance."""
        engine = ScoringEngine()
        
        poor_data = {
            "role": "Developer",
            "salary": 65000,
            "work_days_expected": 22,
            "attendance_days_present": 15,
            "late_count": 8,
            "absence_unexcused": 3,
            "leaves_approved": 1,
            "project_deliverables_completed": 3,
            "expected_deliverables": 8,
            "quality_issues": 5,
            "manager_remarks": "Poor performance and reliability issues",
            "disciplinary_remarks": "Multiple warnings for tardiness and missed deadlines",
            "overtime_hours": 0,
            "customer_complaints": 2,
            "revenue_generated": 50000
        }
        
        result = engine.compute_performance_score(poor_data)
        
        assert result["performance_index"] <= 50
        assert result["attendance_score"] <= 60
        assert result["punctuality_score"] <= 40
        assert result["output_score"] <= 50
        assert result["quality_score"] <= 40
        assert result["behavior_score"] <= 50
        assert "explanation" in result
        assert "Poor" in result["explanation"]["summary"]
    
    def test_attendance_score_calculation(self):
        """Test attendance score calculation with various scenarios."""
        engine = ScoringEngine()
        
        # Perfect attendance
        perfect_data = {
            "work_days_expected": 22,
            "attendance_days_present": 22,
            "leaves_approved": 0,
            "absence_unexcused": 0
        }
        score = engine._calculate_attendance_score(perfect_data)
        assert score == 100
        
        # With approved leaves
        with_leaves_data = {
            "work_days_expected": 22,
            "attendance_days_present": 20,
            "leaves_approved": 2,
            "absence_unexcused": 0
        }
        score = engine._calculate_attendance_score(with_leaves_data)
        assert score == 100  # Should be perfect when accounting for approved leaves
        
        # With unexcused absences
        unexcused_data = {
            "work_days_expected": 22,
            "attendance_days_present": 20,
            "leaves_approved": 0,
            "absence_unexcused": 2
        }
        score = engine._calculate_attendance_score(unexcused_data)
        assert score < 90  # Should be penalized for unexcused absences
    
    def test_punctuality_score_calculation(self):
        """Test punctuality score calculation."""
        engine = ScoringEngine()
        
        # No late arrivals
        perfect_data = {"late_count": 0, "work_days_expected": 22}
        score = engine._calculate_punctuality_score(perfect_data)
        assert score == 100
        
        # Few late arrivals
        few_late_data = {"late_count": 2, "work_days_expected": 22}
        score = engine._calculate_punctuality_score(few_late_data)
        assert 70 <= score <= 90
        
        # Many late arrivals
        many_late_data = {"late_count": 10, "work_days_expected": 22}
        score = engine._calculate_punctuality_score(many_late_data)
        assert score <= 40
    
    def test_output_score_with_role_adjustment(self):
        """Test output score calculation with role-based adjustments."""
        engine = ScoringEngine()
        
        # Senior developer (higher expectations)
        senior_data = {
            "project_deliverables_completed": 8,
            "expected_deliverables": 8,
            "role": "senior developer"
        }
        from app.services.scoring_engine import ROLE_BASELINES
        role_baseline = ROLE_BASELINES["senior developer"]
        score = engine._calculate_output_score(senior_data, role_baseline)
        
        # Should be lower than 100 because senior has higher expectations
        assert score < 85
        
        # Junior developer (lower expectations)
        junior_data = {
            "project_deliverables_completed": 8,
            "expected_deliverables": 8,
            "role": "junior developer"
        }
        role_baseline = ROLE_BASELINES["junior developer"]
        score = engine._calculate_output_score(junior_data, role_baseline)
        
        # Should be higher because junior has lower expectations
        assert score >= 85
    
    def test_behavior_sentiment_analysis(self):
        """Test behavior scoring based on sentiment analysis."""
        engine = ScoringEngine()
        
        # Positive remarks
        positive_text = "excellent performance and outstanding dedication"
        score, keywords = engine._analyze_text_sentiment(positive_text)
        assert score > 0
        assert "excellent" in keywords
        assert "outstanding" in keywords
        
        # Negative remarks
        negative_text = "poor performance with multiple issues and complaints"
        score, keywords = engine._analyze_text_sentiment(negative_text)
        assert score < 0
        assert "poor" in keywords
        assert "issues" in keywords
        
        # Mixed remarks
        mixed_text = "good technical skills but poor communication and late deliveries"
        score, keywords = engine._analyze_text_sentiment(mixed_text)
        assert "good" in keywords
        assert "poor" in keywords
    
    def test_quality_score_calculation(self):
        """Test quality score calculation."""
        engine = ScoringEngine()
        
        from app.services.scoring_engine import ROLE_BASELINES
        role_baseline = ROLE_BASELINES["developer"]
        
        # Perfect quality
        perfect_data = {
            "quality_issues": 0,
            "customer_complaints": 0,
            "project_deliverables_completed": 8
        }
        score = engine._calculate_quality_score(perfect_data, role_baseline)
        assert score >= 95
        
        # With quality issues
        issues_data = {
            "quality_issues": 3,
            "customer_complaints": 1,
            "project_deliverables_completed": 8
        }
        score = engine._calculate_quality_score(issues_data, role_baseline)
        assert score <= 60
    
    def test_cost_efficiency_calculation(self):
        """Test cost efficiency score calculation."""
        engine = ScoringEngine()
        
        # High revenue generator
        high_revenue_data = {
            "revenue_generated": 500000,
            "salary": 75000,
            "overtime_hours": 10
        }
        score = engine._calculate_cost_score(high_revenue_data)
        assert score >= 80
        
        # Low revenue generator
        low_revenue_data = {
            "revenue_generated": 25000,
            "salary": 75000,
            "overtime_hours": 20
        }
        score = engine._calculate_cost_score(low_revenue_data)
        assert score <= 50
        
        # Non-revenue role (should handle gracefully)
        non_revenue_data = {
            "revenue_generated": 0,
            "salary": 55000,
            "overtime_hours": 5
        }
        score = engine._calculate_cost_score(non_revenue_data)
        assert 0 <= score <= 100
    
    def test_explanation_generation(self):
        """Test that explanations are properly generated."""
        engine = ScoringEngine()
        
        sample_data = {
            "role": "Developer",
            "salary": 70000,
            "work_days_expected": 22,
            "attendance_days_present": 21,
            "late_count": 1,
            "absence_unexcused": 0,
            "leaves_approved": 1,
            "project_deliverables_completed": 8,
            "expected_deliverables": 8,
            "quality_issues": 1,
            "manager_remarks": "Good performance with minor improvements needed",
            "disciplinary_remarks": "",
            "overtime_hours": 8,
            "customer_complaints": 0,
            "revenue_generated": 300000
        }
        
        result = engine.compute_performance_score(sample_data)
        explanation = result["explanation"]
        
        # Check explanation structure
        assert "summary" in explanation
        assert "component_details" in explanation
        assert "matched_keywords" in explanation
        assert "performance_level" in explanation
        
        # Check component details
        assert "attendance" in explanation["component_details"]
        assert "punctuality" in explanation["component_details"]
        assert "output" in explanation["component_details"]
        assert "quality" in explanation["component_details"]
        assert "behavior" in explanation["component_details"]
        assert "cost" in explanation["component_details"]
        
        # Check that summary is meaningful
        assert len(explanation["summary"]) > 20
        assert explanation["performance_level"] in ["Excellent", "Good", "Average", "Below Average", "Poor"]
    
    def test_custom_configuration(self):
        """Test scoring engine with custom configuration."""
        custom_config = {
            "weights": {
                "attendance": 0.3,
                "punctuality": 0.1,
                "output": 0.3,
                "quality": 0.2,
                "behavior": 0.05,
                "cost": 0.05
            },
            "thresholds": {
                "attendance_excellent": 0.98,
                "attendance_good": 0.95,
                "attendance_poor": 0.85,
                "punctuality_late_threshold": 2,
                "output_excellent": 1.15,
                "output_good": 1.05,
                "output_poor": 0.85,
                "quality_max_issues": 1,
                "behavior_neutral_threshold": 0,
                "cost_efficiency_threshold": 1.2
            }
        }
        
        engine = ScoringEngine(custom_config)
        
        assert engine.config == custom_config
        
        # Test that custom weights are used
        sample_data = {
            "role": "Developer",
            "salary": 70000,
            "work_days_expected": 22,
            "attendance_days_present": 22,
            "late_count": 0,
            "absence_unexcused": 0,
            "leaves_approved": 0,
            "project_deliverables_completed": 8,
            "expected_deliverables": 8,
            "quality_issues": 0,
            "manager_remarks": "Good performance",
            "disciplinary_remarks": "",
            "overtime_hours": 5,
            "customer_complaints": 0,
            "revenue_generated": 200000
        }
        
        result = engine.compute_performance_score(sample_data)
        
        # Should get a valid score
        assert 0 <= result["performance_index"] <= 100
        assert "explanation" in result
