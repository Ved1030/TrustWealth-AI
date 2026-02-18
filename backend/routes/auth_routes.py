from fastapi import APIRouter

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register")
def register():
    return {"message": "registered"}
    

@router.post("/login")
def login():
    return {"access_token": "test_token"}
