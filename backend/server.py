from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, date
from bson import ObjectId

import random
import string
from datetime import timedelta
import jwt



ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, field_schema):
        field_schema.update(type="string")


# User Profile Models


# JWT Secret Key (in production, use environment variable)
JWT_SECRET = os.environ.get("JWT_SECRET", "your-secret-key-change-in-production")
JWT_ALGORITHM = "HS256"

# Authentication Models
class PhoneLogin(BaseModel):
    phone_number: str

class OTPVerify(BaseModel):
    phone_number: str
    otp: str

class GoogleLogin(BaseModel):
    google_token: str
    email: str
    name: str

class AuthResponse(BaseModel):
    success: bool
    user_id: Optional[str] = None
    token: Optional[str] = None
    is_new_user: bool = False
    message: str

# OTP Storage (in production, use Redis or similar)
otp_storage = {}  # {phone_number: {otp: string, expires: datetime}}

def generate_otp() -> str:
    """Generate a 6-digit OTP"""
    return ''.join(random.choices(string.digits, k=6))

def create_access_token(user_id: str) -> str:
    """Create JWT token"""
    expire = datetime.utcnow() + timedelta(days=30)
    to_encode = {"user_id": user_id, "exp": expire}
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

def verify_token(token: str) -> Optional[str]:
    """Verify JWT token and return user_id"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload.get("user_id")
    except:
        return None

class UserProfile(BaseModel):
    user_id: str
    name: str
    age: int
    gender: str
    weight: float  # in kg
    height: float  # in cm
    activity_level: str  # sedentary, lightly_active, moderately_active, very_active, extra_active
    goal: str  # lose_weight, maintain, gain_weight
    daily_calorie_goal: Optional[float] = None
    daily_water_goal: Optional[int] = 8  # glasses
    family_id: Optional[str] = None  # Link to family
    created_at: datetime = Field(default_factory=datetime.utcnow)


class UserProfileCreate(BaseModel):
    name: str
    age: int
    gender: str
    weight: float
    height: float
    activity_level: str
    goal: str


# Family Models
class Family(BaseModel):
    family_id: str
    family_name: str
    admin_id: str  # User who created the family
    created_at: datetime = Field(default_factory=datetime.utcnow)


class FamilyCreate(BaseModel):
    family_name: str
    admin_id: str


class FamilyMember(BaseModel):
    family_id: str
    user_id: str
    relation: str  # mother, father, son, daughter, etc.
    role: str = "member"  # admin or member
    joined_at: datetime = Field(default_factory=datetime.utcnow)


class FamilyMemberAdd(BaseModel):
    user_id: str
    relation: str


# Notification Models
class Notification(BaseModel):
    family_id: str
    user_id: str  # Person who missed meal/medicine
    type: str  # missed_meal, missed_medicine
    message: str
    meal_type: Optional[str] = None
    medicine_name: Optional[str] = None
    read: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)


class NotificationCreate(BaseModel):
    family_id: str
    user_id: str
    type: str
    message: str
    meal_type: Optional[str] = None
    medicine_name: Optional[str] = None


# Nutrition Models
class FoodItem(BaseModel):
    name: str
    calories: float
    protein: float
    carbs: float
    fats: float
    fiber: Optional[float] = 0
    serving_size: str


class MealLog(BaseModel):
    user_id: str
    date: str  # YYYY-MM-DD format
    meal_type: str  # breakfast, lunch, dinner, snack
    foods: List[FoodItem]
    total_calories: float
    total_protein: float
    total_carbs: float
    total_fats: float
    created_at: datetime = Field(default_factory=datetime.utcnow)


class MealLogCreate(BaseModel):
    user_id: str
    meal_type: str
    foods: List[FoodItem]


# Water Tracking Models
class WaterLog(BaseModel):
    user_id: str
    date: str
    glasses: int
    ml: int
    created_at: datetime = Field(default_factory=datetime.utcnow)


class WaterLogCreate(BaseModel):
    user_id: str
    glasses: int


# Medicine Models
class Medicine(BaseModel):
    user_id: str
    name: str
    dosage: str
    frequency: str  # daily, twice_daily, thrice_daily, custom
    times: List[str]  # HH:MM format
    active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)


class MedicineCreate(BaseModel):
    user_id: str
    name: str
    dosage: str
    frequency: str
    times: List[str]


# Reminder Models
class Reminder(BaseModel):
    user_id: str
    type: str  # water, exercise, walking, sleep, wakeup
    time: str  # HH:MM format
    frequency: str  # daily, custom
    days: Optional[List[str]] = []  # for custom frequency
    active: bool = True
    message: Optional[str] = ""
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ReminderCreate(BaseModel):
    user_id: str
    type: str
    time: str
    frequency: str
    days: Optional[List[str]] = []
    message: Optional[str] = ""


# Weight Tracking Models
class WeightLog(BaseModel):
    user_id: str
    date: str
    weight: float
    created_at: datetime = Field(default_factory=datetime.utcnow)


class WeightLogCreate(BaseModel):
    user_id: str
    weight: float


# Helper Functions
def calculate_bmr(weight: float, height: float, age: int, gender: str) -> float:
    """Calculate Basal Metabolic Rate using Mifflin-St Jeor Equation"""
    if gender.lower() == "male":
        return (10 * weight) + (6.25 * height) - (5 * age) + 5
    else:
        return (10 * weight) + (6.25 * height) - (5 * age) - 161


def calculate_daily_calories(bmr: float, activity_level: str, goal: str) -> float:
    """Calculate daily calorie needs based on activity level and goal"""
    activity_multipliers = {
        "sedentary": 1.2,
        "lightly_active": 1.375,
        "moderately_active": 1.55,
        "very_active": 1.725,
        "extra_active": 1.9
    }
    
    tdee = bmr * activity_multipliers.get(activity_level, 1.2)
    
    if goal == "lose_weight":
        return tdee - 500  # 500 calorie deficit
    elif goal == "gain_weight":
        return tdee + 500  # 500 calorie surplus
    else:
        return tdee


def calculate_bmi(weight: float, height: float) -> float:
    """Calculate BMI"""
    height_m = height / 100
    return weight / (height_m ** 2)


# API Routes


# Authentication Routes
@api_router.post("/auth/send-otp", response_model=AuthResponse)
async def send_otp(login: PhoneLogin):
    """Send OTP to phone number"""
    phone_number = login.phone_number
    
    # Generate OTP
    otp = generate_otp()
    
    # Store OTP with expiration (10 minutes)
    otp_storage[phone_number] = {
        "otp": otp,
        "expires": datetime.utcnow() + timedelta(minutes=10)
    }
    
    # In production, send OTP via SMS service (Twilio, etc.)
    # For development, we'll just log it
    print(f"OTP for {phone_number}: {otp}")
    
    return AuthResponse(
        success=True,
        message=f"OTP sent to {phone_number}. For demo: {otp}",
        is_new_user=False
    )


@api_router.post("/auth/verify-otp", response_model=AuthResponse)
async def verify_otp(verify: OTPVerify):
    """Verify OTP and login/register user"""
    phone_number = verify.phone_number
    otp = verify.otp
    
    # Check if OTP exists
    if phone_number not in otp_storage:
        raise HTTPException(status_code=400, detail="OTP not found. Please request a new one.")
    
    stored_data = otp_storage[phone_number]
    
    # Check if OTP is expired
    if datetime.utcnow() > stored_data["expires"]:
        del otp_storage[phone_number]
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new one.")
    
    # Verify OTP
    if stored_data["otp"] != otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    
    # OTP verified, remove from storage
    del otp_storage[phone_number]
    
    # Check if user exists
    user = await db.users.find_one({"phone_number": phone_number})
    
    if user:
        # Existing user
        token = create_access_token(user["user_id"])
        return AuthResponse(
            success=True,
            user_id=user["user_id"],
            token=token,
            is_new_user=False,
            message="Login successful"
        )
    else:
        # New user - create basic account
        user_id = str(ObjectId())
        user_data = {
            "user_id": user_id,
            "phone_number": phone_number,
            "created_at": datetime.utcnow()
        }
        await db.users.insert_one(user_data)
        
        token = create_access_token(user_id)
        return AuthResponse(
            success=True,
            user_id=user_id,
            token=token,
            is_new_user=True,
            message="Account created successfully"
        )


@api_router.post("/auth/google", response_model=AuthResponse)
async def google_login(google_auth: GoogleLogin):
    """Login with Google"""
    # In production, verify google_token with Google API
    # For now, we'll trust the email and name from frontend
    
    email = google_auth.email
    name = google_auth.name
    
    # Check if user exists
    user = await db.users.find_one({"email": email})
    
    if user:
        # Existing user
        token = create_access_token(user["user_id"])
        return AuthResponse(
            success=True,
            user_id=user["user_id"],
            token=token,
            is_new_user=False,
            message="Login successful"
        )
    else:
        # New user - create account
        user_id = str(ObjectId())
        user_data = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "created_at": datetime.utcnow()
        }
        await db.users.insert_one(user_data)
        
        token = create_access_token(user_id)
        return AuthResponse(
            success=True,
            user_id=user_id,
            token=token,
            is_new_user=True,
            message="Account created successfully"
        )


# User Profile Routes
@api_router.post("/users", response_model=Dict[str, Any])
async def create_user_profile(user: UserProfileCreate):
    # Calculate BMR and daily calorie goal
    bmr = calculate_bmr(user.weight, user.height, user.age, user.gender)
    daily_calories = calculate_daily_calories(bmr, user.activity_level, user.goal)
    bmi = calculate_bmi(user.weight, user.height)
    
    user_id = str(ObjectId())
    
    user_data = {
        "user_id": user_id,
        **user.dict(),
        "daily_calorie_goal": daily_calories,
        "bmi": bmi,
        "created_at": datetime.utcnow()
    }
    
    await db.users.insert_one(user_data)
    return {"user_id": user_id, "daily_calorie_goal": daily_calories, "bmi": bmi}


@api_router.get("/users/{user_id}")
async def get_user_profile(user_id: str):
    user = await db.users.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user["_id"] = str(user["_id"])
    return user


@api_router.put("/users/{user_id}")
async def update_user_profile(user_id: str, user: UserProfileCreate):
    # Recalculate BMR and daily calorie goal
    bmr = calculate_bmr(user.weight, user.height, user.age, user.gender)
    daily_calories = calculate_daily_calories(bmr, user.activity_level, user.goal)
    bmi = calculate_bmi(user.weight, user.height)
    
    user_data = {
        **user.dict(),
        "daily_calorie_goal": daily_calories,
        "bmi": bmi
    }
    
    result = await db.users.update_one(
        {"user_id": user_id},
        {"$set": user_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"success": True, "daily_calorie_goal": daily_calories, "bmi": bmi}


# Meal Logging Routes
@api_router.post("/meals")
async def log_meal(meal: MealLogCreate):
    # Calculate totals
    total_calories = sum(food.calories for food in meal.foods)
    total_protein = sum(food.protein for food in meal.foods)
    total_carbs = sum(food.carbs for food in meal.foods)
    total_fats = sum(food.fats for food in meal.foods)
    
    today = datetime.utcnow().strftime("%Y-%m-%d")
    
    meal_data = {
        **meal.dict(),
        "date": today,
        "total_calories": total_calories,
        "total_protein": total_protein,
        "total_carbs": total_carbs,
        "total_fats": total_fats,
        "created_at": datetime.utcnow()
    }
    
    result = await db.meals.insert_one(meal_data)
    return {
        "success": True,
        "meal_id": str(result.inserted_id),
        "total_calories": total_calories,
        "total_protein": total_protein,
        "total_carbs": total_carbs,
        "total_fats": total_fats
    }


@api_router.get("/meals/{user_id}")
async def get_meals(user_id: str, date: Optional[str] = None):
    query = {"user_id": user_id}
    if date:
        query["date"] = date
    
    meals = await db.meals.find(query).sort("created_at", -1).to_list(100)
    for meal in meals:
        meal["_id"] = str(meal["_id"])
    return meals


@api_router.get("/meals/{user_id}/summary/{date}")
async def get_daily_summary(user_id: str, date: str):
    meals = await db.meals.find({"user_id": user_id, "date": date}).to_list(100)
    
    total_calories = sum(meal["total_calories"] for meal in meals)
    total_protein = sum(meal["total_protein"] for meal in meals)
    total_carbs = sum(meal["total_carbs"] for meal in meals)
    total_fats = sum(meal["total_fats"] for meal in meals)
    
    return {
        "date": date,
        "total_calories": total_calories,
        "total_protein": total_protein,
        "total_carbs": total_carbs,
        "total_fats": total_fats,
        "meal_count": len(meals)
    }


# Water Tracking Routes
@api_router.post("/water")
async def log_water(water: WaterLogCreate):
    today = datetime.utcnow().strftime("%Y-%m-%d")
    ml = water.glasses * 250  # 1 glass = 250ml
    
    # Check if log exists for today
    existing = await db.water.find_one({"user_id": water.user_id, "date": today})
    
    if existing:
        # Update existing log
        new_glasses = existing["glasses"] + water.glasses
        new_ml = existing["ml"] + ml
        await db.water.update_one(
            {"user_id": water.user_id, "date": today},
            {"$set": {"glasses": new_glasses, "ml": new_ml}}
        )
        return {"success": True, "glasses": new_glasses, "ml": new_ml}
    else:
        # Create new log
        water_data = {
            "user_id": water.user_id,
            "date": today,
            "glasses": water.glasses,
            "ml": ml,
            "created_at": datetime.utcnow()
        }
        await db.water.insert_one(water_data)
        return {"success": True, "glasses": water.glasses, "ml": ml}


@api_router.get("/water/{user_id}/{date}")
async def get_water_log(user_id: str, date: str):
    water_log = await db.water.find_one({"user_id": user_id, "date": date})
    if water_log:
        water_log["_id"] = str(water_log["_id"])
        return water_log
    return {"user_id": user_id, "date": date, "glasses": 0, "ml": 0}


# Medicine Routes
@api_router.post("/medicine")
async def add_medicine(medicine: MedicineCreate):
    medicine_data = {
        **medicine.dict(),
        "active": True,
        "created_at": datetime.utcnow()
    }
    result = await db.medicine.insert_one(medicine_data)
    return {"success": True, "medicine_id": str(result.inserted_id)}


@api_router.get("/medicine/{user_id}")
async def get_medicines(user_id: str):
    medicines = await db.medicine.find({"user_id": user_id, "active": True}).to_list(100)
    for medicine in medicines:
        medicine["_id"] = str(medicine["_id"])
    return medicines


@api_router.delete("/medicine/{medicine_id}")
async def delete_medicine(medicine_id: str):
    result = await db.medicine.update_one(
        {"_id": ObjectId(medicine_id)},
        {"$set": {"active": False}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Medicine not found")
    return {"success": True}


# Reminder Routes
@api_router.post("/reminders")
async def create_reminder(reminder: ReminderCreate):
    reminder_data = {
        **reminder.dict(),
        "active": True,
        "created_at": datetime.utcnow()
    }
    result = await db.reminders.insert_one(reminder_data)
    return {"success": True, "reminder_id": str(result.inserted_id)}


@api_router.get("/reminders/{user_id}")
async def get_reminders(user_id: str):
    reminders = await db.reminders.find({"user_id": user_id, "active": True}).to_list(100)
    for reminder in reminders:
        reminder["_id"] = str(reminder["_id"])
    return reminders


@api_router.delete("/reminders/{reminder_id}")
async def delete_reminder(reminder_id: str):
    result = await db.reminders.update_one(
        {"_id": ObjectId(reminder_id)},
        {"$set": {"active": False}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Reminder not found")
    return {"success": True}


# Weight Tracking Routes
@api_router.post("/weight")
async def log_weight(weight: WeightLogCreate):
    today = datetime.utcnow().strftime("%Y-%m-%d")
    
    weight_data = {
        **weight.dict(),
        "date": today,
        "created_at": datetime.utcnow()
    }
    
    result = await db.weight.insert_one(weight_data)
    return {"success": True, "weight_id": str(result.inserted_id)}


@api_router.get("/weight/{user_id}")
async def get_weight_logs(user_id: str, limit: int = 30):
    weights = await db.weight.find({"user_id": user_id}).sort("date", -1).limit(limit).to_list(limit)
    for weight in weights:
        weight["_id"] = str(weight["_id"])
    return weights



# Family Management Routes
@api_router.post("/families")
async def create_family(family: FamilyCreate):
    family_id = str(ObjectId())
    
    family_data = {
        "family_id": family_id,
        **family.dict(),
        "created_at": datetime.utcnow()
    }
    
    await db.families.insert_one(family_data)
    
    # Add admin as first family member
    member_data = {
        "family_id": family_id,
        "user_id": family.admin_id,
        "relation": "admin",
        "role": "admin",
        "joined_at": datetime.utcnow()
    }
    await db.family_members.insert_one(member_data)
    
    # Update user's family_id
    await db.users.update_one(
        {"user_id": family.admin_id},
        {"$set": {"family_id": family_id}}
    )
    
    return {"success": True, "family_id": family_id}


@api_router.get("/families/{family_id}")
async def get_family(family_id: str):
    family = await db.families.find_one({"family_id": family_id})
    if not family:
        raise HTTPException(status_code=404, detail="Family not found")
    family["_id"] = str(family["_id"])
    return family


@api_router.post("/families/{family_id}/members")
async def add_family_member(family_id: str, member: FamilyMemberAdd):
    # Check if family exists
    family = await db.families.find_one({"family_id": family_id})
    if not family:
        raise HTTPException(status_code=404, detail="Family not found")
    
    # Add member
    member_data = {
        "family_id": family_id,
        **member.dict(),
        "role": "member",
        "joined_at": datetime.utcnow()
    }
    await db.family_members.insert_one(member_data)
    
    # Update user's family_id
    await db.users.update_one(
        {"user_id": member.user_id},
        {"$set": {"family_id": family_id}}
    )
    
    return {"success": True}


@api_router.get("/families/{family_id}/members")
async def get_family_members(family_id: str):
    members = await db.family_members.find({"family_id": family_id}).to_list(100)
    
    # Get user details for each member
    member_details = []
    for member in members:
        user = await db.users.find_one({"user_id": member["user_id"]})
        if user:
            member_details.append({
                "user_id": member["user_id"],
                "name": user.get("name", "Unknown"),
                "relation": member["relation"],
                "role": member["role"],
                "age": user.get("age"),
                "gender": user.get("gender"),
                "joined_at": member["joined_at"]
            })
    
    return member_details


@api_router.get("/families/{family_id}/status")
async def get_family_status(family_id: str):
    """Get health status of all family members"""
    from datetime import datetime, timedelta
    
    today = datetime.utcnow().strftime("%Y-%m-%d")
    now = datetime.utcnow()
    
    members = await db.family_members.find({"family_id": family_id}).to_list(100)
    
    status_list = []
    for member in members:
        user_id = member["user_id"]
        user = await db.users.find_one({"user_id": user_id})
        
        if not user:
            continue
        
        # Check meals for today
        meals_today = await db.meals.find({
            "user_id": user_id,
            "date": today
        }).to_list(100)
        
        meal_types_logged = [meal["meal_type"] for meal in meals_today]
        
        # Expected meal types
        expected_meals = ["breakfast", "lunch", "dinner"]
        missed_meals = [m for m in expected_meals if m not in meal_types_logged]
        
        # Check medicines
        medicines = await db.medicine.find({
            "user_id": user_id,
            "active": True
        }).to_list(100)
        
        # Simple check: if they have medicines, assume they should take them
        medicine_count = len(medicines)
        
        # Check water intake
        water_log = await db.water.find_one({
            "user_id": user_id,
            "date": today
        })
        water_glasses = water_log["glasses"] if water_log else 0
        water_goal = user.get("daily_water_goal", 8)
        
        status_list.append({
            "user_id": user_id,
            "name": user.get("name", "Unknown"),
            "relation": member["relation"],
            "meals_logged": len(meals_today),
            "meals_expected": 3,
            "missed_meals": missed_meals,
            "medicine_count": medicine_count,
            "water_intake": water_glasses,
            "water_goal": water_goal,
            "needs_attention": len(missed_meals) > 0
        })
    
    return status_list


# Notification Routes
@api_router.post("/notifications")
async def create_notification(notification: NotificationCreate):
    notification_data = {
        **notification.dict(),
        "read": False,
        "created_at": datetime.utcnow()
    }
    result = await db.notifications.insert_one(notification_data)
    return {"success": True, "notification_id": str(result.inserted_id)}


@api_router.get("/notifications/{user_id}")
async def get_notifications(user_id: str, unread_only: bool = False):
    # Get user's family_id
    user = await db.users.find_one({"user_id": user_id})
    if not user or not user.get("family_id"):
        return []
    
    family_id = user["family_id"]
    
    query = {"family_id": family_id}
    if unread_only:
        query["read"] = False
    
    notifications = await db.notifications.find(query).sort("created_at", -1).limit(50).to_list(50)
    
    # Get names for users mentioned in notifications
    for notif in notifications:
        notif["_id"] = str(notif["_id"])
        notified_user = await db.users.find_one({"user_id": notif["user_id"]})
        if notified_user:
            notif["user_name"] = notified_user.get("name", "Family member")
    
    return notifications


@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str):
    result = await db.notifications.update_one(
        {"_id": ObjectId(notification_id)},
        {"$set": {"read": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"success": True}


@api_router.get("/families/{family_id}/alerts")
async def get_family_alerts(family_id: str):
    """Get recent alerts for missed meals/medicines"""
    # Get unread notifications for this family
    notifications = await db.notifications.find({
        "family_id": family_id,
        "read": False
    }).sort("created_at", -1).limit(20).to_list(20)
    
    for notif in notifications:
        notif["_id"] = str(notif["_id"])
        user = await db.users.find_one({"user_id": notif["user_id"]})
        if user:
            notif["user_name"] = user.get("name", "Family member")
    
    return notifications


# Food Database Routes (Basic food items)
@api_router.get("/foods/search")
async def search_foods(q: str):
    # Basic food database - you can expand this or integrate with an external API
    basic_foods = [
        {"name": "Rice (1 cup)", "calories": 206, "protein": 4.3, "carbs": 45, "fats": 0.4, "fiber": 0.6, "serving_size": "1 cup"},
        {"name": "Chicken Breast (100g)", "calories": 165, "protein": 31, "carbs": 0, "fats": 3.6, "fiber": 0, "serving_size": "100g"},
        {"name": "Egg (1 large)", "calories": 78, "protein": 6.3, "carbs": 0.6, "fats": 5.3, "fiber": 0, "serving_size": "1 egg"},
        {"name": "Banana (1 medium)", "calories": 105, "protein": 1.3, "carbs": 27, "fats": 0.4, "fiber": 3.1, "serving_size": "1 medium"},
        {"name": "Apple (1 medium)", "calories": 95, "protein": 0.5, "carbs": 25, "fats": 0.3, "fiber": 4.4, "serving_size": "1 medium"},
        {"name": "Bread (1 slice)", "calories": 79, "protein": 2.7, "carbs": 15, "fats": 1, "fiber": 0.8, "serving_size": "1 slice"},
        {"name": "Milk (1 cup)", "calories": 149, "protein": 7.7, "carbs": 11.7, "fats": 7.9, "fiber": 0, "serving_size": "1 cup"},
        {"name": "Oatmeal (1 cup)", "calories": 166, "protein": 5.9, "carbs": 28, "fats": 3.6, "fiber": 4, "serving_size": "1 cup"},
        {"name": "Salmon (100g)", "calories": 208, "protein": 20, "carbs": 0, "fats": 13, "fiber": 0, "serving_size": "100g"},
        {"name": "Broccoli (1 cup)", "calories": 55, "protein": 3.7, "carbs": 11, "fats": 0.6, "fiber": 5.1, "serving_size": "1 cup"},
        {"name": "Pasta (1 cup)", "calories": 220, "protein": 8, "carbs": 43, "fats": 1.3, "fiber": 2.5, "serving_size": "1 cup"},
        {"name": "Yogurt (1 cup)", "calories": 149, "protein": 8.5, "carbs": 11.4, "fats": 8, "fiber": 0, "serving_size": "1 cup"},
        {"name": "Almonds (28g)", "calories": 164, "protein": 6, "carbs": 6, "fats": 14, "fiber": 3.5, "serving_size": "28g"},
        {"name": "Sweet Potato (1 medium)", "calories": 112, "protein": 2, "carbs": 26, "fats": 0.1, "fiber": 3.9, "serving_size": "1 medium"},
        {"name": "Tomato (1 medium)", "calories": 22, "protein": 1.1, "carbs": 4.8, "fats": 0.2, "fiber": 1.5, "serving_size": "1 medium"},
    ]
    
    query_lower = q.lower()
    results = [food for food in basic_foods if query_lower in food["name"].lower()]
    return results


# Health Routes
@api_router.get("/")
async def root():
    return {"message": "Health Tracker API", "status": "running"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
