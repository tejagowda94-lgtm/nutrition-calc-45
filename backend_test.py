#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Health Tracker App
Tests all CRUD operations for user profiles, meals, water, medicine, reminders, and weight tracking
"""

import requests
import json
import uuid
from datetime import datetime, date
import time

# Backend URL from environment
BACKEND_URL = "https://nutrition-calc-45.preview.emergentagent.com/api"

class HealthTrackerAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.test_user_id = None
        self.test_results = {
            "user_profile": {"passed": 0, "failed": 0, "errors": []},
            "meal_logging": {"passed": 0, "failed": 0, "errors": []},
            "food_search": {"passed": 0, "failed": 0, "errors": []},
            "water_tracking": {"passed": 0, "failed": 0, "errors": []},
            "medicine_reminder": {"passed": 0, "failed": 0, "errors": []},
            "general_reminders": {"passed": 0, "failed": 0, "errors": []},
            "weight_tracking": {"passed": 0, "failed": 0, "errors": []}
        }
    
    def log_result(self, category, test_name, success, error_msg=None):
        """Log test result"""
        if success:
            self.test_results[category]["passed"] += 1
            print(f"✅ {test_name}")
        else:
            self.test_results[category]["failed"] += 1
            self.test_results[category]["errors"].append(f"{test_name}: {error_msg}")
            print(f"❌ {test_name}: {error_msg}")
    
    def test_api_health(self):
        """Test basic API health"""
        print("\n🔍 Testing API Health...")
        try:
            response = requests.get(f"{self.base_url}/")
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "running":
                    print("✅ API Health Check - Backend is running")
                    return True
                else:
                    print(f"❌ API Health Check - Unexpected response: {data}")
                    return False
            else:
                print(f"❌ API Health Check - Status code: {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ API Health Check - Connection error: {str(e)}")
            return False
    
    def test_user_profile_management(self):
        """Test User Profile CRUD operations"""
        print("\n🔍 Testing User Profile Management API...")
        
        # Test 1: Create User Profile
        user_data = {
            "name": "Sarah Johnson",
            "age": 28,
            "gender": "female",
            "weight": 65.5,
            "height": 165.0,
            "activity_level": "moderately_active",
            "goal": "lose_weight"
        }
        
        try:
            response = requests.post(f"{self.base_url}/users", json=user_data)
            if response.status_code == 200:
                data = response.json()
                if "user_id" in data and "daily_calorie_goal" in data and "bmi" in data:
                    self.test_user_id = data["user_id"]
                    # Verify BMI calculation (65.5 / (1.65^2) = ~24.1)
                    expected_bmi = 65.5 / (1.65 ** 2)
                    if abs(data["bmi"] - expected_bmi) < 0.1:
                        self.log_result("user_profile", "Create User Profile with BMI calculation", True)
                    else:
                        self.log_result("user_profile", "Create User Profile with BMI calculation", False, 
                                      f"BMI calculation incorrect. Expected ~{expected_bmi:.1f}, got {data['bmi']}")
                else:
                    self.log_result("user_profile", "Create User Profile", False, "Missing required fields in response")
            else:
                self.log_result("user_profile", "Create User Profile", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("user_profile", "Create User Profile", False, str(e))
        
        if not self.test_user_id:
            print("❌ Cannot continue user profile tests without user_id")
            return
        
        # Test 2: Get User Profile
        try:
            response = requests.get(f"{self.base_url}/users/{self.test_user_id}")
            if response.status_code == 200:
                data = response.json()
                if data.get("name") == "Sarah Johnson" and data.get("age") == 28:
                    self.log_result("user_profile", "Get User Profile", True)
                else:
                    self.log_result("user_profile", "Get User Profile", False, "Data mismatch")
            else:
                self.log_result("user_profile", "Get User Profile", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("user_profile", "Get User Profile", False, str(e))
        
        # Test 3: Update User Profile
        update_data = {
            "name": "Sarah Johnson",
            "age": 29,
            "gender": "female",
            "weight": 63.0,
            "height": 165.0,
            "activity_level": "very_active",
            "goal": "maintain"
        }
        
        try:
            response = requests.put(f"{self.base_url}/users/{self.test_user_id}", json=update_data)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "daily_calorie_goal" in data and "bmi" in data:
                    self.log_result("user_profile", "Update User Profile with recalculation", True)
                else:
                    self.log_result("user_profile", "Update User Profile", False, "Missing success or calculation fields")
            else:
                self.log_result("user_profile", "Update User Profile", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("user_profile", "Update User Profile", False, str(e))
    
    def test_food_search_api(self):
        """Test Food Search API"""
        print("\n🔍 Testing Food Search API...")
        
        # Test 1: Search for chicken
        try:
            response = requests.get(f"{self.base_url}/foods/search", params={"q": "chicken"})
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    # Check if chicken breast is in results
                    chicken_found = any("chicken" in food["name"].lower() for food in data)
                    if chicken_found:
                        # Verify nutrition data structure
                        first_food = data[0]
                        required_fields = ["name", "calories", "protein", "carbs", "fats", "serving_size"]
                        if all(field in first_food for field in required_fields):
                            self.log_result("food_search", "Search foods with nutrition data", True)
                        else:
                            self.log_result("food_search", "Search foods", False, "Missing nutrition fields")
                    else:
                        self.log_result("food_search", "Search foods", False, "Chicken not found in results")
                else:
                    self.log_result("food_search", "Search foods", False, "Empty or invalid response")
            else:
                self.log_result("food_search", "Search foods", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("food_search", "Search foods", False, str(e))
        
        # Test 2: Search for rice
        try:
            response = requests.get(f"{self.base_url}/foods/search", params={"q": "rice"})
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("food_search", "Search multiple food items", True)
                else:
                    self.log_result("food_search", "Search multiple food items", False, "Invalid response format")
            else:
                self.log_result("food_search", "Search multiple food items", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("food_search", "Search multiple food items", False, str(e))
    
    def test_meal_logging_api(self):
        """Test Meal Logging and Nutrition API"""
        print("\n🔍 Testing Meal Logging and Nutrition API...")
        
        if not self.test_user_id:
            print("❌ Cannot test meals without user_id")
            return
        
        # Test 1: Log a meal
        meal_data = {
            "user_id": self.test_user_id,
            "meal_type": "breakfast",
            "foods": [
                {
                    "name": "Oatmeal (1 cup)",
                    "calories": 166,
                    "protein": 5.9,
                    "carbs": 28,
                    "fats": 3.6,
                    "fiber": 4,
                    "serving_size": "1 cup"
                },
                {
                    "name": "Banana (1 medium)",
                    "calories": 105,
                    "protein": 1.3,
                    "carbs": 27,
                    "fats": 0.4,
                    "fiber": 3.1,
                    "serving_size": "1 medium"
                }
            ]
        }
        
        try:
            response = requests.post(f"{self.base_url}/meals", json=meal_data)
            if response.status_code == 200:
                data = response.json()
                expected_calories = 166 + 105  # 271
                expected_protein = 5.9 + 1.3   # 7.2
                
                if (data.get("success") and 
                    abs(data.get("total_calories", 0) - expected_calories) < 0.1 and
                    abs(data.get("total_protein", 0) - expected_protein) < 0.1):
                    self.log_result("meal_logging", "Log meal with nutrition calculation", True)
                else:
                    self.log_result("meal_logging", "Log meal", False, 
                                  f"Nutrition calculation error. Expected calories: {expected_calories}, got: {data.get('total_calories')}")
            else:
                self.log_result("meal_logging", "Log meal", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("meal_logging", "Log meal", False, str(e))
        
        # Test 2: Get meal history
        try:
            response = requests.get(f"{self.base_url}/meals/{self.test_user_id}")
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    meal = data[0]
                    if meal.get("meal_type") == "breakfast" and len(meal.get("foods", [])) == 2:
                        self.log_result("meal_logging", "Get meal history", True)
                    else:
                        self.log_result("meal_logging", "Get meal history", False, "Data structure mismatch")
                else:
                    self.log_result("meal_logging", "Get meal history", False, "No meals found")
            else:
                self.log_result("meal_logging", "Get meal history", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("meal_logging", "Get meal history", False, str(e))
        
        # Test 3: Get daily summary
        today = datetime.now().strftime("%Y-%m-%d")
        try:
            response = requests.get(f"{self.base_url}/meals/{self.test_user_id}/summary/{today}")
            if response.status_code == 200:
                data = response.json()
                if ("total_calories" in data and "total_protein" in data and 
                    "total_carbs" in data and "total_fats" in data):
                    self.log_result("meal_logging", "Get daily nutrition summary", True)
                else:
                    self.log_result("meal_logging", "Get daily nutrition summary", False, "Missing nutrition fields")
            else:
                self.log_result("meal_logging", "Get daily nutrition summary", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("meal_logging", "Get daily nutrition summary", False, str(e))
    
    def test_water_tracking_api(self):
        """Test Water Tracking API"""
        print("\n🔍 Testing Water Tracking API...")
        
        if not self.test_user_id:
            print("❌ Cannot test water tracking without user_id")
            return
        
        # Test 1: Log water intake
        water_data = {
            "user_id": self.test_user_id,
            "glasses": 3
        }
        
        try:
            response = requests.post(f"{self.base_url}/water", json=water_data)
            if response.status_code == 200:
                data = response.json()
                expected_ml = 3 * 250  # 750ml
                if (data.get("success") and 
                    data.get("glasses") == 3 and 
                    data.get("ml") == expected_ml):
                    self.log_result("water_tracking", "Log water intake with ml conversion", True)
                else:
                    self.log_result("water_tracking", "Log water intake", False, 
                                  f"Conversion error. Expected 750ml, got {data.get('ml')}")
            else:
                self.log_result("water_tracking", "Log water intake", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("water_tracking", "Log water intake", False, str(e))
        
        # Test 2: Log additional water (should update existing log)
        additional_water = {
            "user_id": self.test_user_id,
            "glasses": 2
        }
        
        try:
            response = requests.post(f"{self.base_url}/water", json=additional_water)
            if response.status_code == 200:
                data = response.json()
                if data.get("glasses") == 5 and data.get("ml") == 1250:  # 3 + 2 = 5 glasses, 1250ml
                    self.log_result("water_tracking", "Update daily water log", True)
                else:
                    self.log_result("water_tracking", "Update daily water log", False, 
                                  f"Update failed. Expected 5 glasses/1250ml, got {data.get('glasses')}/{data.get('ml')}")
            else:
                self.log_result("water_tracking", "Update daily water log", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("water_tracking", "Update daily water log", False, str(e))
        
        # Test 3: Get water log
        today = datetime.now().strftime("%Y-%m-%d")
        try:
            response = requests.get(f"{self.base_url}/water/{self.test_user_id}/{today}")
            if response.status_code == 200:
                data = response.json()
                if data.get("glasses") == 5 and data.get("ml") == 1250:
                    self.log_result("water_tracking", "Get daily water log", True)
                else:
                    self.log_result("water_tracking", "Get daily water log", False, "Data mismatch")
            else:
                self.log_result("water_tracking", "Get daily water log", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("water_tracking", "Get daily water log", False, str(e))
    
    def test_medicine_reminder_api(self):
        """Test Medicine Reminder API"""
        print("\n🔍 Testing Medicine Reminder API...")
        
        if not self.test_user_id:
            print("❌ Cannot test medicine reminders without user_id")
            return
        
        # Test 1: Add medicine
        medicine_data = {
            "user_id": self.test_user_id,
            "name": "Vitamin D3",
            "dosage": "1000 IU",
            "frequency": "daily",
            "times": ["08:00"]
        }
        
        medicine_id = None
        try:
            response = requests.post(f"{self.base_url}/medicine", json=medicine_data)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "medicine_id" in data:
                    medicine_id = data["medicine_id"]
                    self.log_result("medicine_reminder", "Add medicine", True)
                else:
                    self.log_result("medicine_reminder", "Add medicine", False, "Missing success or medicine_id")
            else:
                self.log_result("medicine_reminder", "Add medicine", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("medicine_reminder", "Add medicine", False, str(e))
        
        # Test 2: Get medicines
        try:
            response = requests.get(f"{self.base_url}/medicine/{self.test_user_id}")
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    medicine = data[0]
                    if (medicine.get("name") == "Vitamin D3" and 
                        medicine.get("dosage") == "1000 IU" and
                        medicine.get("active") == True):
                        self.log_result("medicine_reminder", "Get medicines list", True)
                    else:
                        self.log_result("medicine_reminder", "Get medicines list", False, "Data mismatch")
                else:
                    self.log_result("medicine_reminder", "Get medicines list", False, "No medicines found")
            else:
                self.log_result("medicine_reminder", "Get medicines list", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("medicine_reminder", "Get medicines list", False, str(e))
        
        # Test 3: Delete medicine
        if medicine_id:
            try:
                response = requests.delete(f"{self.base_url}/medicine/{medicine_id}")
                if response.status_code == 200:
                    data = response.json()
                    if data.get("success"):
                        self.log_result("medicine_reminder", "Delete medicine", True)
                    else:
                        self.log_result("medicine_reminder", "Delete medicine", False, "Success flag not set")
                else:
                    self.log_result("medicine_reminder", "Delete medicine", False, f"Status code: {response.status_code}")
            except Exception as e:
                self.log_result("medicine_reminder", "Delete medicine", False, str(e))
        else:
            self.log_result("medicine_reminder", "Delete medicine", False, "No medicine_id to delete")
    
    def test_general_reminders_api(self):
        """Test General Reminders API"""
        print("\n🔍 Testing General Reminders API...")
        
        if not self.test_user_id:
            print("❌ Cannot test reminders without user_id")
            return
        
        # Test 1: Create water reminder
        reminder_data = {
            "user_id": self.test_user_id,
            "type": "water",
            "time": "10:00",
            "frequency": "daily",
            "message": "Time to drink water!"
        }
        
        reminder_id = None
        try:
            response = requests.post(f"{self.base_url}/reminders", json=reminder_data)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "reminder_id" in data:
                    reminder_id = data["reminder_id"]
                    self.log_result("general_reminders", "Create water reminder", True)
                else:
                    self.log_result("general_reminders", "Create water reminder", False, "Missing success or reminder_id")
            else:
                self.log_result("general_reminders", "Create water reminder", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("general_reminders", "Create water reminder", False, str(e))
        
        # Test 2: Create exercise reminder
        exercise_reminder = {
            "user_id": self.test_user_id,
            "type": "exercise",
            "time": "18:00",
            "frequency": "daily",
            "message": "Time for your workout!"
        }
        
        try:
            response = requests.post(f"{self.base_url}/reminders", json=exercise_reminder)
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    self.log_result("general_reminders", "Create exercise reminder", True)
                else:
                    self.log_result("general_reminders", "Create exercise reminder", False, "Success flag not set")
            else:
                self.log_result("general_reminders", "Create exercise reminder", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("general_reminders", "Create exercise reminder", False, str(e))
        
        # Test 3: Get reminders
        try:
            response = requests.get(f"{self.base_url}/reminders/{self.test_user_id}")
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) >= 2:
                    # Check for water and exercise reminders
                    types = [r.get("type") for r in data]
                    if "water" in types and "exercise" in types:
                        self.log_result("general_reminders", "Get reminders list", True)
                    else:
                        self.log_result("general_reminders", "Get reminders list", False, f"Missing reminder types. Found: {types}")
                else:
                    self.log_result("general_reminders", "Get reminders list", False, f"Expected 2+ reminders, got {len(data) if isinstance(data, list) else 0}")
            else:
                self.log_result("general_reminders", "Get reminders list", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("general_reminders", "Get reminders list", False, str(e))
        
        # Test 4: Delete reminder
        if reminder_id:
            try:
                response = requests.delete(f"{self.base_url}/reminders/{reminder_id}")
                if response.status_code == 200:
                    data = response.json()
                    if data.get("success"):
                        self.log_result("general_reminders", "Delete reminder", True)
                    else:
                        self.log_result("general_reminders", "Delete reminder", False, "Success flag not set")
                else:
                    self.log_result("general_reminders", "Delete reminder", False, f"Status code: {response.status_code}")
            except Exception as e:
                self.log_result("general_reminders", "Delete reminder", False, str(e))
        else:
            self.log_result("general_reminders", "Delete reminder", False, "No reminder_id to delete")
    
    def test_weight_tracking_api(self):
        """Test Weight Tracking API"""
        print("\n🔍 Testing Weight Tracking API...")
        
        if not self.test_user_id:
            print("❌ Cannot test weight tracking without user_id")
            return
        
        # Test 1: Log weight
        weight_data = {
            "user_id": self.test_user_id,
            "weight": 63.2
        }
        
        try:
            response = requests.post(f"{self.base_url}/weight", json=weight_data)
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "weight_id" in data:
                    self.log_result("weight_tracking", "Log weight entry", True)
                else:
                    self.log_result("weight_tracking", "Log weight entry", False, "Missing success or weight_id")
            else:
                self.log_result("weight_tracking", "Log weight entry", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("weight_tracking", "Log weight entry", False, str(e))
        
        # Test 2: Log another weight entry
        weight_data2 = {
            "user_id": self.test_user_id,
            "weight": 62.8
        }
        
        try:
            response = requests.post(f"{self.base_url}/weight", json=weight_data2)
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    self.log_result("weight_tracking", "Log multiple weight entries", True)
                else:
                    self.log_result("weight_tracking", "Log multiple weight entries", False, "Success flag not set")
            else:
                self.log_result("weight_tracking", "Log multiple weight entries", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("weight_tracking", "Log multiple weight entries", False, str(e))
        
        # Test 3: Get weight history
        try:
            response = requests.get(f"{self.base_url}/weight/{self.test_user_id}")
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) >= 2:
                    # Check if weights are sorted by date (most recent first)
                    weights = [w.get("weight") for w in data]
                    if 62.8 in weights and 63.2 in weights:
                        self.log_result("weight_tracking", "Get weight history", True)
                    else:
                        self.log_result("weight_tracking", "Get weight history", False, f"Weight data mismatch. Found: {weights}")
                else:
                    self.log_result("weight_tracking", "Get weight history", False, f"Expected 2+ entries, got {len(data) if isinstance(data, list) else 0}")
            else:
                self.log_result("weight_tracking", "Get weight history", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("weight_tracking", "Get weight history", False, str(e))
        
        # Test 4: Get weight history with limit
        try:
            response = requests.get(f"{self.base_url}/weight/{self.test_user_id}", params={"limit": 1})
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) == 1:
                    self.log_result("weight_tracking", "Get weight history with limit", True)
                else:
                    self.log_result("weight_tracking", "Get weight history with limit", False, f"Expected 1 entry, got {len(data) if isinstance(data, list) else 0}")
            else:
                self.log_result("weight_tracking", "Get weight history with limit", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("weight_tracking", "Get weight history with limit", False, str(e))
    
    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Health Tracker API Tests...")
        print(f"Backend URL: {self.base_url}")
        
        # Test API health first
        if not self.test_api_health():
            print("❌ Backend is not accessible. Stopping tests.")
            return False
        
        # Run all test suites
        self.test_user_profile_management()
        self.test_food_search_api()
        self.test_meal_logging_api()
        self.test_water_tracking_api()
        self.test_medicine_reminder_api()
        self.test_general_reminders_api()
        self.test_weight_tracking_api()
        
        # Print summary
        self.print_summary()
        return True
    
    def print_summary(self):
        """Print test results summary"""
        print("\n" + "="*60)
        print("📊 TEST RESULTS SUMMARY")
        print("="*60)
        
        total_passed = 0
        total_failed = 0
        
        for category, results in self.test_results.items():
            passed = results["passed"]
            failed = results["failed"]
            total_passed += passed
            total_failed += failed
            
            status = "✅" if failed == 0 else "❌"
            category_name = category.replace("_", " ").title()
            print(f"{status} {category_name}: {passed} passed, {failed} failed")
            
            # Print errors if any
            if results["errors"]:
                for error in results["errors"]:
                    print(f"   • {error}")
        
        print("-" * 60)
        print(f"TOTAL: {total_passed} passed, {total_failed} failed")
        
        if total_failed == 0:
            print("🎉 All tests passed!")
        else:
            print(f"⚠️  {total_failed} tests failed")
        
        print("="*60)

if __name__ == "__main__":
    tester = HealthTrackerAPITester()
    tester.run_all_tests()