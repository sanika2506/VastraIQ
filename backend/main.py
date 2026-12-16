import business
import wardrobe
from auth import api
from auth import app as app

api.include_router(business.router)
api.include_router(wardrobe.router)
app.include_router(api)
