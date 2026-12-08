# Казус 1: професия на клиента (банково дело)

Учебен проект по „Изкуствени невронни мрежи“, екип ADC.

Банката не знае професията на част от клиентите си. Малка невронна мрежа предлага трите най-вероятни професионални групи по 7 полета от клиентския запис. Уеб приложение показва предложенията на служителя, а когато моделът не е достатъчно сигурен, казва „Недостатъчно данни, уточнете с клиента“.

**Резултат върху test (6 129 клиента):** първото предложение е вярно в 52,1% от случаите (критерий ≥ 51%), а верният отговор е сред трите в 80,5% (критерий ≥ 75%).

## Съдържание

| Файл или папка | Какво е |
| --- | --- |
| `kazus_1_bank_crm_profession.ipynb` | Notebook-ът по CRISP-DM, изпълнен от начало до край |
| `bank_marketing.zip` | Данните (UCI Bank Marketing), които notebook-ът зарежда |
| `bank_crm_profession.zip` | Моделът, записан с `export_for_web`: `model.keras`, `saved_model/`, `web/` |
| `webapp/` | Уеб приложението (HTML + JavaScript + TensorFlow.js), готово за публикуване |
| `diagrams/` | Диаграмите на четирите архитектури, на финалния модел и на пътя на данните |
| `presentation/` | Презентацията (PowerPoint) |

## Как се отваря notebook-ът

Notebook-ът е вече изпълнен и графиките са вътре; за разглеждане е достатъчно да се отвори в Jupyter, VS Code или Google Colab.

За повторно изпълнение (около 15 минути):

```
python -m venv .venv
.venv\Scripts\activate          # Windows
source .venv/bin/activate       # macOS / Linux
pip install tensorflow pandas scikit-learn scipy matplotlib jupyter
jupyter lab
```

`bank_marketing.zip` трябва да е в същата папка като notebook-а.

## Как се пуска уеб приложението

Страницата зарежда модела с `fetch`, затова се отваря през уеб сървър, а не с двоен клик:

```
cd webapp
python -m http.server 8000
```

После в браузъра: `http://localhost:8000`. Нужен е интернет, защото TensorFlow.js се зарежда от CDN.

За демонстрация на качване на файл: таб „Много клиенти (CSV)“ и файлът `webapp/demo_klienti.csv`.

## Публикуване в GitHub Pages

1. Settings → Pages → Source: „Deploy from a branch“, клон `main`, папка `/ (root)`.
2. След около минута приложението е на `https://<потребител>.github.io/<хранилище>/webapp/`.

## Данни

Moro, S., Cortez, P., & Rita, P. (2014). A data-driven approach to predict the success of bank telemarketing. Decision Support Systems, 62, 22–31. Данните са от UCI Machine Learning Repository, лиценз CC BY 4.0.

## Екип ADC

| Член | Роля |
| --- | --- |
| Цветомир | Документация и координация |
| Александър | Работа с данни |
| Димая | Алгоритми и моделиране |
