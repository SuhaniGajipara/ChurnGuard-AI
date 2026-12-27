# ChurnGuard AI — Dataset Instructions

Place the **IBM Telco Customer Churn** dataset CSV file in this directory:

```
data/WA_Fn-UseC_-Telco-Customer-Churn.csv
```

## Download Source

- Kaggle: https://www.kaggle.com/datasets/blastchar/telco-customer-churn

## Expected Columns

`customerID`, `gender`, `SeniorCitizen`, `Partner`, `Dependents`, `tenure`, `PhoneService`, `MultipleLines`, `InternetService`, `OnlineSecurity`, `OnlineBackup`, `DeviceProtection`, `TechSupport`, `StreamingTV`, `StreamingMovies`, `Contract`, `PaperlessBilling`, `PaymentMethod`, `MonthlyCharges`, `TotalCharges`, `Churn`

> **Note:** Do not commit the raw dataset CSV to version control if restricted by license or repository size limits. Uploaded CSVs via the web UI are validated in memory and never overwrite the original training dataset.
