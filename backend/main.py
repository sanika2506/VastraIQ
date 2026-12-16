import business
import classify
import cutting
import designer
import wardrobe
from auth import api
from auth import app as app

api.include_router(business.router)
api.include_router(classify.router)
api.include_router(cutting.router)
api.include_router(designer.router)
api.include_router(wardrobe.router)
app.include_router(api)
