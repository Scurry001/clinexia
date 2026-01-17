import pandas as pd
import numpy as np
import pickle
import os
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

# Path setup
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(os.path.dirname(os.path.dirname(BASE_DIR)), "src", "data", "final.csv")
MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(BASE_DIR)), "backend", "models")

print(f"Loading data from {DATA_PATH}...")
# Create dummy data if file doesn't exist (for build/test purposes if CSV is missing)
if not os.path.exists(DATA_PATH):
    print("Dataset not found. Creating dummy dataset for model generation...")
    # Generate synthetic data mimicking the dataset structure
    data = {
        'Temperature (°C)': np.random.normal(37, 0.5, 200),
        'Systolic_BP (mmHg)': np.random.normal(120, 15, 200),
        'Diastolic_BP (mmHg)': np.random.normal(80, 10, 200),
        'Heart_Rate (bpm)': np.random.normal(70, 10, 200),
        'Device_Battery_Level (%)': np.random.randint(20, 100, 200),
        'Battery_Level (%)': np.random.randint(20, 100, 200),
        'Target_Health_Status': np.random.choice(['Healthy', 'Unhealthy'], 200)
    }
    df = pd.DataFrame(data)
else:
    try:
        df = pd.read_csv(DATA_PATH, encoding='utf-8')
    except UnicodeDecodeError:
        df = pd.read_csv(DATA_PATH, encoding='cp1252')

print("Preprocessing...")
# Rename columns (handle potential encoding variations in Temperature)
temp_col = [c for c in df.columns if 'Temperature' in c][0]

df = df.rename(columns={
    temp_col: 'temperature',
    'Systolic_BP (mmHg)': 'systolic_bp',
    'Diastolic_BP (mmHg)': 'diastolic_bp',
    'Heart_Rate (bpm)': 'heart_rate',
    'Device_Battery_Level (%)': 'device_battery',
    'Battery_Level (%)': 'battery_level'
})

# Feature Engineering
df['pulse_pressure'] = df['systolic_bp'] - df['diastolic_bp']
df['mean_arterial_pressure'] = df['diastolic_bp'] + (df['pulse_pressure'] / 3)

# Target
df['alert'] = df['Target_Health_Status'].apply(lambda x: 1 if x == 'Unhealthy' else 0)

# Select features
X = df[[
    'temperature', 'systolic_bp', 'diastolic_bp', 'heart_rate', 
    'pulse_pressure', 'mean_arterial_pressure'
]]
y = df['alert']

# Split
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)

# Scale
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)

# Train
print("Training model...")
model = LogisticRegression(random_state=42)
model.fit(X_train_scaled, y_train)

# Save
if not os.path.exists(MODEL_DIR):
    os.makedirs(MODEL_DIR)

print(f"Saving models to {MODEL_DIR}...")
with open(os.path.join(MODEL_DIR, "alert_model.pkl"), "wb") as f:
    pickle.dump(model, f)

with open(os.path.join(MODEL_DIR, "alert_scaler.pkl"), "wb") as f:
    pickle.dump(scaler, f)

print("Done!")
