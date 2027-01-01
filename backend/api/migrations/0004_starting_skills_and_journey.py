"""Starting content for the new homepage sections, editable in the studio.

Everything here comes from Karuna's public GitHub profile and repositories.
"""
from django.db import migrations

SKILLS = [
    ('Machine learning', 'scikit-learn, NumPy, Pandas, SciPy, Matplotlib, Plotly'),
    ('Deep learning and vision', 'PyTorch, YOLO, OpenCV'),
    ('Backend', 'Django, FastAPI, Express.js, PostgreSQL, MongoDB'),
    ('Frontend', 'React, Tailwind CSS, Streamlit, Bootstrap'),
    ('Tools', 'Git, GitHub, GitLab, Postman, Figma, Cloudflare'),
]
JOURNEY = [
    ('2022', 'First repositories', 'Small sites and a calculator, published on GitHub.', ''),
    ('2024', 'Full-stack with JavaScript',
     'React, Node and Express projects, including a blog with separate frontend and backend.',
     'https://github.com/subedikaruna/blog-frontend'),
    ('2026', 'AI Udaan Series',
     'Notebooks working through NumPy and Pandas, then regression, KNN, SVMs, random forests and boosting.',
     'https://github.com/subedikaruna/AI-Udaan-Series'),
    ('2026', 'Models people can use',
     'Helmet detection with a custom YOLO model, a goat weight predictor and a chatbot that runs on a local language model.',
     'https://github.com/subedikaruna/helmet-prediction'),
]


def add(apps, schema_editor):
    SkillGroup = apps.get_model('api', 'SkillGroup')
    JourneyItem = apps.get_model('api', 'JourneyItem')
    for order, (name, items) in enumerate(SKILLS):
        SkillGroup.objects.create(name=name, items=items, sort_order=order)
    for order, (period, title, description, link) in enumerate(JOURNEY):
        JourneyItem.objects.create(period=period, title=title, description=description, link=link, sort_order=order)


class Migration(migrations.Migration):
    dependencies = [('api', '0003_studio_journal_and_publishing')]
    operations = [migrations.RunPython(add, migrations.RunPython.noop)]
