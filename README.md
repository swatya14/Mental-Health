# MindNest — Complete Mental Wellness Project

This project combines the MindNest landing page and student check-in form with the original FastAPI + scikit-learn prediction model.

## Project structure

```text
MindNest_Complete_Project/
├── main.py
├── requirements.txt
├── README.md
├── Mental_Health_Model.pkl
├── Student Social Media And Mental Health Impact.csv
├── ML_Project(1).ipynb
└── static/
    ├── index.html
    ├── style.css
    ├── app.css
    └── script.js
```

## Requirements

- Python 3.10–3.12 recommended.
- Install the pinned packages. The model was serialized with scikit-learn 1.6.1, so the matching version is pinned in `requirements.txt`.

## Run locally

### Windows (PowerShell)

```powershell
py -m venv .venv
.venv\\Scripts\\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn main:app --reload
```

### macOS / Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn main:app --reload
```

Then open:

- Website: http://127.0.0.1:8000
- API health: http://127.0.0.1:8000/api/health
- Interactive API docs: http://127.0.0.1:8000/docs

The frontend calls `/predict` on the same origin. You do not need to open the HTML file directly or configure a separate frontend server.

## Prediction input fields

The API expects the same student features as the original project: age, gender, country, academic level, most-used platform, purpose of use, average daily usage hours, daily unlocks, study hours, physical activity hours, sleep hours per night, and stress level.

## Important note

The returned score is a machine-learning estimate based on the supplied dataset/model. It is not a mental-health diagnosis, screening result, or substitute for a qualified professional. Do not use it for emergency decisions. If someone may be in immediate danger, contact local emergency services or a trusted professional.

## Model compatibility

If model loading fails, confirm that you installed dependencies from `requirements.txt` in a clean virtual environment. In particular, do not casually upgrade scikit-learn beyond the pinned version because pickle/joblib model files can be version-sensitive.
