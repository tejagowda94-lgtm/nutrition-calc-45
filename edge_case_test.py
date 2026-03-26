#!/usr/bin/env python3
"""
Edge Case and Error Handling Tests for Health Tracker API
Tests invalid data, missing fields, and error responses
"""

import requests
import json

# Backend URL from environment
BACKEND_URL = "https://nutrition-calc-45.preview.emergentagent.com/api"

class EdgeCaseAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.test_results = {"passed": 0, "failed": 0, "errors": []}
    
    def log_result(self, test_name, success, error_msg=None):
        """Log test result"""
        if success:
            self.test_results["passed"] += 1
            print(f"✅ {test_name}")
        else:
            self.test_results["failed"] += 1
            self.test_results["errors"].append(f"{test_name}: {error_msg}")
            print(f"❌ {test_name}: {error_msg}")
    
    def test_invalid_user_operations(self):
        """Test operations with invalid user IDs"""
        print("\n🔍 Testing Invalid User Operations...")
        
        # Test 1: Get non-existent user
        try:
            response = requests.get(f"{self.base_url}/users/invalid_user_id")
            if response.status_code == 404:
                self.log_result("Get non-existent user returns 404", True)
            else:
                self.log_result("Get non-existent user returns 404", False, f"Expected 404, got {response.status_code}")
        except Exception as e:
            self.log_result("Get non-existent user returns 404", False, str(e))
        
        # Test 2: Update non-existent user
        try:
            update_data = {
                "name": "Test User",
                "age": 25,
                "gender": "male",
                "weight": 70.0,
                "height": 175.0,
                "activity_level": "moderately_active",
                "goal": "maintain"
            }
            response = requests.put(f"{self.base_url}/users/invalid_user_id", json=update_data)
            if response.status_code == 404:
                self.log_result("Update non-existent user returns 404", True)
            else:
                self.log_result("Update non-existent user returns 404", False, f"Expected 404, got {response.status_code}")
        except Exception as e:
            self.log_result("Update non-existent user returns 404", False, str(e))
    
    def test_invalid_medicine_operations(self):
        """Test medicine operations with invalid data"""
        print("\n🔍 Testing Invalid Medicine Operations...")
        
        # Test 1: Delete non-existent medicine
        try:
            response = requests.delete(f"{self.base_url}/medicine/507f1f77bcf86cd799439011")  # Valid ObjectId format but non-existent
            if response.status_code == 404:
                self.log_result("Delete non-existent medicine returns 404", True)
            else:
                self.log_result("Delete non-existent medicine returns 404", False, f"Expected 404, got {response.status_code}")
        except Exception as e:
            self.log_result("Delete non-existent medicine returns 404", False, str(e))
    
    def test_invalid_reminder_operations(self):
        """Test reminder operations with invalid data"""
        print("\n🔍 Testing Invalid Reminder Operations...")
        
        # Test 1: Delete non-existent reminder
        try:
            response = requests.delete(f"{self.base_url}/reminders/507f1f77bcf86cd799439011")  # Valid ObjectId format but non-existent
            if response.status_code == 404:
                self.log_result("Delete non-existent reminder returns 404", True)
            else:
                self.log_result("Delete non-existent reminder returns 404", False, f"Expected 404, got {response.status_code}")
        except Exception as e:
            self.log_result("Delete non-existent reminder returns 404", False, str(e))
    
    def test_empty_search_queries(self):
        """Test food search with edge cases"""
        print("\n🔍 Testing Food Search Edge Cases...")
        
        # Test 1: Search with non-existent food
        try:
            response = requests.get(f"{self.base_url}/foods/search", params={"q": "nonexistentfood123"})
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) == 0:
                    self.log_result("Search non-existent food returns empty list", True)
                else:
                    self.log_result("Search non-existent food returns empty list", False, f"Expected empty list, got {len(data)} items")
            else:
                self.log_result("Search non-existent food returns empty list", False, f"Expected 200, got {response.status_code}")
        except Exception as e:
            self.log_result("Search non-existent food returns empty list", False, str(e))
        
        # Test 2: Search with empty query
        try:
            response = requests.get(f"{self.base_url}/foods/search", params={"q": ""})
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("Search with empty query handles gracefully", True)
                else:
                    self.log_result("Search with empty query handles gracefully", False, "Invalid response format")
            else:
                self.log_result("Search with empty query handles gracefully", False, f"Expected 200, got {response.status_code}")
        except Exception as e:
            self.log_result("Search with empty query handles gracefully", False, str(e))
    
    def test_data_persistence(self):
        """Test data persistence across requests"""
        print("\n🔍 Testing Data Persistence...")
        
        # Create a user and verify data persists
        user_data = {
            "name": "Persistence Test User",
            "age": 30,
            "gender": "male",
            "weight": 75.0,
            "height": 180.0,
            "activity_level": "lightly_active",
            "goal": "gain_weight"
        }
        
        user_id = None
        try:
            # Create user
            response = requests.post(f"{self.base_url}/users", json=user_data)
            if response.status_code == 200:
                data = response.json()
                user_id = data.get("user_id")
                
                # Verify user persists by retrieving it
                get_response = requests.get(f"{self.base_url}/users/{user_id}")
                if get_response.status_code == 200:
                    user_data_retrieved = get_response.json()
                    if user_data_retrieved.get("name") == "Persistence Test User":
                        self.log_result("User data persists in database", True)
                    else:
                        self.log_result("User data persists in database", False, "Retrieved data doesn't match")
                else:
                    self.log_result("User data persists in database", False, f"Failed to retrieve user: {get_response.status_code}")
            else:
                self.log_result("User data persists in database", False, f"Failed to create user: {response.status_code}")
        except Exception as e:
            self.log_result("User data persists in database", False, str(e))
        
        # Test meal data persistence
        if user_id:
            meal_data = {
                "user_id": user_id,
                "meal_type": "lunch",
                "foods": [
                    {
                        "name": "Test Food",
                        "calories": 100,
                        "protein": 10,
                        "carbs": 15,
                        "fats": 5,
                        "serving_size": "1 serving"
                    }
                ]
            }
            
            try:
                # Log meal
                response = requests.post(f"{self.base_url}/meals", json=meal_data)
                if response.status_code == 200:
                    # Verify meal persists
                    get_response = requests.get(f"{self.base_url}/meals/{user_id}")
                    if get_response.status_code == 200:
                        meals = get_response.json()
                        if isinstance(meals, list) and len(meals) > 0:
                            if meals[0].get("meal_type") == "lunch":
                                self.log_result("Meal data persists in database", True)
                            else:
                                self.log_result("Meal data persists in database", False, "Meal data mismatch")
                        else:
                            self.log_result("Meal data persists in database", False, "No meals found")
                    else:
                        self.log_result("Meal data persists in database", False, f"Failed to retrieve meals: {get_response.status_code}")
                else:
                    self.log_result("Meal data persists in database", False, f"Failed to log meal: {response.status_code}")
            except Exception as e:
                self.log_result("Meal data persists in database", False, str(e))
    
    def run_edge_case_tests(self):
        """Run all edge case tests"""
        print("🧪 Starting Edge Case and Error Handling Tests...")
        print(f"Backend URL: {self.base_url}")
        
        self.test_invalid_user_operations()
        self.test_invalid_medicine_operations()
        self.test_invalid_reminder_operations()
        self.test_empty_search_queries()
        self.test_data_persistence()
        
        # Print summary
        self.print_summary()
    
    def print_summary(self):
        """Print test results summary"""
        print("\n" + "="*60)
        print("📊 EDGE CASE TEST RESULTS")
        print("="*60)
        
        passed = self.test_results["passed"]
        failed = self.test_results["failed"]
        
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        
        if self.test_results["errors"]:
            print("\nErrors:")
            for error in self.test_results["errors"]:
                print(f"   • {error}")
        
        if failed == 0:
            print("🎉 All edge case tests passed!")
        else:
            print(f"⚠️  {failed} edge case tests failed")
        
        print("="*60)

if __name__ == "__main__":
    tester = EdgeCaseAPITester()
    tester.run_edge_case_tests()