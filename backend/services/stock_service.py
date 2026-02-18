import yfinance as yf
import pandas as pd


class StockService:

    def fetch_stock(self, symbol: str):

        try:

            df = yf.download(
                symbol,
                period="5d",
                interval="1d",
                auto_adjust=True,
                progress=False
            )

            if df is None or df.empty:
                return None

            # Flatten MultiIndex safely
            if isinstance(df.columns, pd.MultiIndex):
                df.columns = df.columns.get_level_values(0)

            df = df.reset_index()

            # Convert column names to lowercase safely
            df.columns = [str(col).lower() for col in df.columns]

            # Remove duplicate columns
            df = df.loc[:, ~df.columns.duplicated()]

            return df

        except Exception as e:

            print("Fetch error:", e)

            return None


service = StockService()
