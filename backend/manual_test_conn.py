import asyncio
from sqlalchemy.ext.asyncio import create_async_engine

async def test(url):
    print(f"Testing {url}...")
    try:
        engine = create_async_engine(url)
        # Try a quick connect with a short execution timeout
        async with engine.connect() as conn:
            print(f"✓ Success with {url}!")
    except Exception as e:
        print(f"✗ Failed with {url}: {e}")

async def main():
    await test("postgresql+asyncpg://postgres:postgres@127.0.0.1:5432/storeready")
    await test("postgresql+asyncpg://postgres:postgres@localhost:5432/storeready")

asyncio.run(main())
