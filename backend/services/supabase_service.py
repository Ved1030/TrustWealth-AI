"""
Centralized Supabase database service.

Single source of truth for all Supabase operations.
Frontend NEVER accesses Supabase directly.
All secrets remain in backend only.
"""

import os
import json
import concurrent.futures
import httpx
from typing import Optional, Callable, Any
from dotenv import load_dotenv
from supabase import create_client, Client
from utils.logger import LoggerManager

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

logger = LoggerManager.get_logger("SupabaseService")


class SupabaseService:
    _instance: Optional["SupabaseService"] = None
    _client: Optional[Client] = None

    def __new__(cls) -> "SupabaseService":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self):
        if self._client is not None:
            return
        self._initialized = False
        self._tables_verified = False
        self._init_client()

    def _init_client(self) -> None:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

        if not url or not key:
            logger.warning(
                "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set. "
                "Using SQLite fallback. Set backend/.env for Supabase."
            )
            self._client = None
            return

        try:
            self._client = create_client(url, key)
            self._initialized = True
            self._set_timeouts()
            logger.info("Supabase client initialized successfully")
            self._init_goal_tables()
        except Exception as e:
            logger.error(f"Failed to initialize Supabase client: {e}")
            self._client = None

    def _init_goal_tables(self) -> None:
        """Check goal-related tables exist at startup. Logs warnings if any are missing."""
        if not self.is_available:
            return
        tables_to_check = [
            "goals", "goal_profiles", "goal_projections", "goal_recommendations",
            "goal_insights",
            "goal_dependencies", "goal_simulations", "monte_carlo_results",
            "life_events", "goal_optimizer_results", "goal_optimizer_allocations",
            "goal_stress_tests", "ai_goal_coach", "goal_alerts",
            "goal_milestones", "goal_activity_log", "goal_health_history",
        ]
        missing = []
        for table_name in tables_to_check:
            try:
                self._client.table(table_name).select("id").limit(1).execute()
                logger.info(f"[DB INIT] Table {table_name} exists")
            except Exception:
                missing.append(table_name)
        if missing:
            logger.warning(f"[DB INIT] Goal-related tables missing: {missing}. Run supabase_schema.sql in the Supabase SQL editor.")

        # Auto-fix missing columns at startup
        self._fix_missing_columns()

    def _set_timeouts(self) -> None:
        try:
            timeout = httpx.Timeout(10.0, connect=5.0)
            if hasattr(self._client, 'postgrest') and hasattr(self._client.postgrest, 'session'):
                self._client.postgrest.session.timeout = timeout
                logger.info("Set postgrest session timeout to 10s")
            if hasattr(self._client, 'auth') and hasattr(self._client.auth, '_session'):
                self._client.auth._session.timeout = timeout
            if hasattr(self._client, 'realtime') and hasattr(self._client.realtime, '_session'):
                self._client.realtime._session.timeout = timeout
        except Exception as e:
            logger.warning(f"Failed to set timeouts: {e}")

    @property
    def client(self) -> Optional[Client]:
        return self._client

    @property
    def is_available(self) -> bool:
        return self._client is not None and self._initialized

    # =====================================================
    # AUTH OPERATIONS
    # =====================================================

    def signup_user(self, email: str, password: str, full_name: str = "") -> dict:
        if not self.is_available:
            logger.error("[AUTH] Supabase not available for signup")
            raise RuntimeError("Supabase not available")
        logger.info(f"[AUTH] Signup started for email={email}")
        try:
            metadata = {}
            if full_name:
                metadata["full_name"] = full_name
            resp = self._client.auth.sign_up({"email": email, "password": password, "data": metadata})
            user = resp.user
            if not user:
                logger.error("[AUTH] sign_up returned no user")
                raise RuntimeError("Signup failed: no user returned from Supabase")
            logger.info(f"[AUTH] Supabase user created id={user.id}")
            try:
                self._client.auth.admin.update_user_by_id(
                    user.id, {"email_confirmed_at": "now"}
                )
                logger.info(f"[AUTH] Email auto-confirmed for user {user.id}")
            except Exception as confirm_err:
                logger.warning(f"[AUTH] Auto-confirm failed (non-fatal): {confirm_err}")
            try:
                self.create_profile(user.id, email, full_name)
                logger.info(f"[AUTH] Profile inserted for user {user.id}")
            except Exception as profile_err:
                logger.error(f"[AUTH] Profile insert failed: {profile_err}")
                raise RuntimeError(f"Profile creation failed: {profile_err}")
            logger.info(f"[AUTH] Signup success for email={email}")
            return {"id": user.id, "email": user.email}
        except RuntimeError:
            raise
        except Exception as e:
            err = str(e)
            logger.error(f"[AUTH] Signup failed: {err}")
            raise

    def login_user(self, email: str, password: str) -> dict:
        if not self.is_available:
            logger.error("[AUTH] Supabase not available for login")
            raise RuntimeError("Supabase not available")
        logger.info(f"[AUTH] Login started for email={email}")
        try:
            resp = self._client.auth.sign_in_with_password({"email": email, "password": password})
            session = resp.session
            user = resp.user
            if not session or not user:
                logger.error(f"[AUTH] Login returned no session/user for email={email}")
                raise RuntimeError("Invalid email or password")
            logger.info(f"[AUTH] Login success for user={user.id}")
            return {
                "access_token": session.access_token,
                "refresh_token": session.refresh_token,
                "user": {"id": user.id, "email": user.email},
            }
        except Exception as e:
            err = str(e)
            logger.error(f"[AUTH] Login failed for email={email}: {err}")
            raise

    def get_user_from_token(self, token: str) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            resp = self._client.auth.get_user(token)
            u = resp.user
            if not u:
                return None
            metadata = getattr(u, "user_metadata", {}) or {}
            return {"id": u.id, "email": u.email, "user_metadata": metadata} if u else None
        except Exception as e:
            logger.error(f"[AUTH] get_user_from_token failed: {type(e).__name__}: {e}")
            return None

    def logout_user(self, token: str) -> bool:
        if not self.is_available:
            return False
        try:
            self._client.auth.admin.sign_out(token)
            return True
        except Exception:
            try:
                self._client.auth.sign_out()
                return True
            except Exception:
                return False

    # =====================================================
    # PROFILE OPERATIONS
    # =====================================================

    def create_profile(self, user_id: str, email: str, full_name: str = "", avatar_url: str = "") -> dict:
        if not self.is_available:
            raise RuntimeError("Supabase not available")
        data = {"id": user_id, "email": email, "full_name": full_name, "avatar_url": avatar_url, "phone_number": "", "country": "", "timezone": "", "subscription_tier": "free", "risk_profile": "moderate"}
        try:
            resp = self._client.table("profiles").insert(data).execute()
            return resp.data[0] if resp.data else data
        except Exception as e:
            logger.error(f"Profile creation failed: {e}")
            return data

    def get_profile(self, user_id: str) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            resp = self._client.table("profiles").select("*").eq("id", user_id).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Get profile failed: {e}")
            return None

    def update_profile(self, user_id: str, updates: dict) -> Optional[dict]:
        if not self.is_available:
            logger.warning(f"[SVC] update_profile: supabase not available for user={user_id}")
            return None
        try:
            logger.info(f"[SVC] update_profile: user={user_id} updates={updates}")
            resp = self._client.table("profiles").update(updates).eq("id", user_id).execute()
            result = resp.data[0] if resp.data else None
            logger.info(f"[SVC] update_profile: result={result is not None}")
            return result
        except Exception as e:
            logger.error(f"[SVC] update_profile: ERROR for user={user_id}: {e}")
            return None

    # =====================================================
    # PORTFOLIO OPERATIONS
    # =====================================================

    def get_or_create_portfolio(self, user_id: str, name: str = "My Portfolio") -> dict:
        if not self.is_available:
            raise RuntimeError("Supabase not available")
        try:
            resp = self._client.table("portfolios").select("*").eq("user_id", user_id).execute()
            if resp.data:
                return resp.data[0]
            data = {"user_id": user_id}
            resp = self._client.table("portfolios").insert(data).execute()
            return resp.data[0] if resp.data else data
        except Exception as e:
            logger.error(f"Get/create portfolio failed: {e}")
            raise

    def get_portfolio(self, user_id: str) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            resp = self._client.table("portfolios").select("*").eq("user_id", user_id).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Get portfolio failed: {e}")
            return None

    # =====================================================
    # HOLDINGS OPERATIONS
    # =====================================================

    def get_holdings(self, portfolio_id: str) -> list:
        if not self.is_available:
            return []
        try:
            resp = self._client.table("holdings").select("*").eq("portfolio_id", portfolio_id).order("created_at").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get holdings failed: {e}")
            return []

    def add_holding(self, user_id: str, portfolio_id: str, data: dict) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            insert_data = {
                "portfolio_id": portfolio_id,
                "user_id": user_id,
                "symbol": data.get("symbol", "").upper(),
                "company_name": data.get("company_name", ""),
                "quantity": float(data.get("quantity", 0)),
                "avg_price": float(data.get("avg_price", 0)),
                "purchase_date": data.get("purchase_date"),
                "sector": data.get("sector", "Other"),
                "notes": data.get("notes", ""),
            }
            resp = self._client.table("holdings").insert(insert_data).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Add holding failed: {e}")
            raise

    def add_holdings_batch(self, user_id: str, portfolio_id: str, holdings: list) -> list:
        if not self.is_available:
            return []
        try:
            rows = []
            for h in holdings:
                rows.append({
                    "portfolio_id": portfolio_id,
                    "user_id": user_id,
                    "symbol": h.get("symbol", "").upper(),
                    "company_name": h.get("company_name", ""),
                    "quantity": float(h.get("quantity", 0)),
                    "avg_price": float(h.get("avg_price", 0)),
                    "purchase_date": h.get("purchase_date"),
                    "sector": h.get("sector", "Other"),
                    "notes": h.get("notes", ""),
                })
            resp = self._client.table("holdings").insert(rows).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Batch insert holdings failed: {e}")
            raise

    def update_holding(self, holding_id: str, data: dict) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            updates = {}
            if "symbol" in data:
                updates["symbol"] = data["symbol"].upper()
            if "company_name" in data:
                updates["company_name"] = data["company_name"]
            if "quantity" in data:
                updates["quantity"] = float(data["quantity"])
            if "avg_price" in data:
                updates["avg_price"] = float(data["avg_price"])
            if "purchase_date" in data:
                updates["purchase_date"] = data["purchase_date"]
            if "sector" in data:
                updates["sector"] = data["sector"]
            if "notes" in data:
                updates["notes"] = data["notes"]
            resp = self._client.table("holdings").update(updates).eq("id", holding_id).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Update holding failed: {e}")
            raise

    def delete_holding(self, holding_id: str) -> bool:
        if not self.is_available:
            return False
        try:
            self._client.table("holdings").delete().eq("id", holding_id).execute()
            return True
        except Exception as e:
            logger.error(f"Delete holding failed: {e}")
            return False

    def delete_all_holdings(self, portfolio_id: str) -> bool:
        if not self.is_available:
            return False
        try:
            self._client.table("holdings").delete().eq("portfolio_id", portfolio_id).execute()
            return True
        except Exception as e:
            logger.error(f"Delete all holdings failed: {e}")
            return False

    def _fix_missing_columns(self) -> bool:
        """Try to add missing columns to goal_insights. Returns True if columns exist (or were added)."""
        if not self.is_available:
            return False

        try:
            # Check if columns already exist
            try:
                self._client.table("goal_insights").select("data").limit(1).execute()
                logger.info("[SCHEMA FIX] Columns already present in goal_insights")
                return True
            except Exception:
                pass

            # Try PostgREST RPC (requires custom execute_sql function)
            rpc_sql = [
                "ALTER TABLE goal_insights ADD COLUMN IF NOT EXISTS data JSONB DEFAULT '{}';",
                "ALTER TABLE goal_insights ADD COLUMN IF NOT EXISTS severity TEXT DEFAULT 'info';",
            ]
            succeeded = 0
            for stmt in rpc_sql:
                try:
                    self._client.rpc("execute_sql", {"query_text": stmt}).execute()
                    succeeded += 1
                except Exception:
                    pass

            if succeeded == len(rpc_sql):
                logger.info("[SCHEMA FIX] Columns added to goal_insights via RPC")
                return True

            # Log SQL for manual execution
            sql = (
                "ALTER TABLE goal_insights ADD COLUMN IF NOT EXISTS data JSONB DEFAULT '{}';\n"
                "ALTER TABLE goal_insights ADD COLUMN IF NOT EXISTS severity TEXT DEFAULT 'info';\n"
                "NOTIFY pgrst, 'reload schema';"
            )
            logger.warning(f"[SCHEMA FIX] Cannot auto-fix. Run this in Supabase editor:\n{sql}")
            return False
        except Exception as e:
            logger.warning(f"[SCHEMA FIX] Error checking/fixing columns (non-fatal): {e}")
            return False

    def ensure_goal_tables(self) -> None:
        """Verify goal-related tables exist (once per session)."""
        if not self.is_available or self._tables_verified:
            return

        self._tables_verified = True
        missing = []
        for table in ["goals", "goal_profiles", "goal_projections", "goal_recommendations", "goal_insights", "goal_dependencies", "goal_simulations", "monte_carlo_results", "life_events", "goal_optimizer_results", "goal_optimizer_allocations", "goal_stress_tests", "ai_goal_coach", "goal_alerts", "goal_milestones", "goal_activity_log", "goal_health_history"]:
            try:
                self._client.table(table).select("id").limit(1).execute()
            except Exception:
                missing.append(table)
        if missing:
            logger.warning(f"[DB GOAL TABLES] Missing in Supabase: {missing}. Run supabase_schema.sql in the Supabase SQL editor.")

    # =====================================================
    # GOALS OPERATIONS
    # =====================================================

    def get_goals(self, user_id: str) -> list:
        if not self.is_available:
            return []
        try:
            self.ensure_goal_tables()
            resp = self._client.table("goals").select("*").eq("user_id", user_id).order("created_at").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goals failed: {e}")
            return []

    def create_goal(self, user_id: str, data: dict) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            self.ensure_goal_tables()
            insert_data = {
                "user_id": user_id,
                "name": data.get("name", ""),
                "goal_type": data.get("goal_type", "custom"),
                "target_amount": float(data.get("target_amount", 0)),
                "current_amount": float(data.get("current_amount", 0)),
                "current_savings": float(data.get("current_savings", 0)),
                "monthly_contribution": float(data.get("monthly_contribution", 0)),
                "category": data.get("category", "Other"),
                "priority": data.get("priority", "important"),
                "risk_profile": data.get("risk_profile", "moderate"),
                "target_date": data.get("target_date"),
                "status": data.get("status", "active"),
                "notes": data.get("notes", ""),
            }
            logger.info(f"[GOAL INSERT] Creating goal: user_id={user_id} name={insert_data['name']} target_amount={insert_data['target_amount']}")
            resp = self._client.table("goals").insert(insert_data).execute()
            created = resp.data[0] if resp.data else None
            logger.info(f"[GOAL INSERT] Goal created: id={created.get('id') if created else 'None'}")
            return created
        except Exception as e:
            logger.error(f"Create goal failed: {e}")
            raise

    def update_goal(self, goal_id: str, data: dict) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            allowed = ("name", "goal_type", "target_amount", "current_amount", "current_savings", "monthly_contribution", "category", "priority", "risk_profile", "target_date", "status", "notes")
            updates = {k: v for k, v in data.items() if k in allowed}
            logger.info(f"[GOAL UPDATE] goal_id={goal_id} updates={updates}")
            resp = self._client.table("goals").update(updates).eq("id", goal_id).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Update goal failed: {e}")
            raise

    def delete_goal(self, goal_id: str) -> bool:
        if not self.is_available:
            return False
        try:
            self._client.table("goals").delete().eq("id", goal_id).execute()
            return True
        except Exception as e:
            logger.error(f"Delete goal failed: {e}")
            return False

    # =====================================================
    # GOAL PROFILES
    # =====================================================

    def get_goal_profiles(self, user_id: str) -> list:
        if not self.is_available: return []
        try:
            self.ensure_goal_tables()
            resp = self._client.table("goal_profiles").select("*").eq("user_id", user_id).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal profiles failed: {e}")
            return []

    def create_or_update_goal_profile(self, user_id: str, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            self.ensure_goal_tables()
            existing = self.get_goal_profiles(user_id)
            payload = {
                "user_id": user_id,
                "age": int(data.get("age", 30)),
                "monthly_salary": float(data.get("monthly_salary", 0)),
                "other_income": float(data.get("other_income", 0)),
                "monthly_expenses": float(data.get("monthly_expenses", 0)),
                "emergency_fund": float(data.get("emergency_fund", 0)),
                "dependents": int(data.get("dependents", 0)),
                "loan_amount": float(data.get("loan_amount", 0)),
                "investment_experience": data.get("investment_experience", "beginner"),
                "risk_profile": data.get("risk_profile", "moderate"),
            }
            if existing:
                resp = self._client.table("goal_profiles").update(payload).eq("user_id", user_id).execute()
            else:
                resp = self._client.table("goal_profiles").insert(payload).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Create/update goal profile failed: {e}")
            raise

    def get_goal_profile(self, user_id: str) -> Optional[dict]:
        self.ensure_goal_tables()
        profiles = self.get_goal_profiles(user_id)
        return profiles[0] if profiles else None

    # =====================================================
    # GOAL PROJECTIONS
    # =====================================================

    def get_goal_projections(self, goal_id: str) -> list:
        if not self.is_available: return []
        try:
            self.ensure_goal_tables()
            resp = self._client.table("goal_projections").select("*").eq("goal_id", goal_id).order("projection_year").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal projections failed: {e}")
            return []

    def create_goal_projections_batch(self, goal_id: str, projections: list) -> bool:
        if not self.is_available or not projections: return False
        try:
            self.ensure_goal_tables()
            rows = []
            for p in projections:
                rows.append({
                    "goal_id": goal_id,
                    "projection_year": p.get("projection_year", 0),
                    "optimistic": p.get("optimistic", 0),
                    "realistic": p.get("realistic", 0),
                    "pessimistic": p.get("pessimistic", 0),
                    "required_value": p.get("required_value", 0),
                    "inflation_adjusted": p.get("inflation_adjusted", 0),
                })
            logger.info(f"[PROJECTIONS BATCH INSERT] goal_id={goal_id} count={len(rows)}")
            self._client.table("goal_projections").insert(rows).execute()
            logger.info(f"[PROJECTIONS BATCH INSERT] Done")
            return True
        except Exception as e:
            logger.error(f"Create goal projections batch failed: {e}")
            return False

    def delete_goal_projections(self, goal_id: str) -> bool:
        if not self.is_available: return False
        try:
            self.ensure_goal_tables()
            self._client.table("goal_projections").delete().eq("goal_id", goal_id).execute()
            return True
        except Exception as e:
            logger.error(f"Delete goal projections failed: {e}")
            return False

    # =====================================================
    # GOAL RECOMMENDATIONS
    # =====================================================

    def get_goal_recommendations(self, goal_id: str) -> list:
        if not self.is_available: return []
        try:
            self.ensure_goal_tables()
            resp = self._client.table("goal_recommendations").select("*").eq("goal_id", goal_id).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal recommendations failed: {e}")
            return []

    def create_goal_recommendation(self, goal_id: str, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            self.ensure_goal_tables()
            insert_data = {
                "goal_id": goal_id,
                "recommendation_type": data.get("recommendation_type", data.get("type", "general")),
                "title": data.get("title", ""),
                "description": data.get("description", ""),
                "priority": data.get("priority", "medium"),
            }
            logger.info(f"[RECOMMENDATION INSERT] goal_id={goal_id} type={insert_data['recommendation_type']} title={insert_data['title']}")
            resp = self._client.table("goal_recommendations").insert(insert_data).execute()
            created = resp.data[0] if resp.data else None
            logger.info(f"[RECOMMENDATION INSERT] Done: id={created.get('id') if created else 'None'}")
            return created
        except Exception as e:
            logger.error(f"Create goal recommendation failed: {e}")
            return None

    def create_goal_recommendations_batch(self, goal_id: str, recommendations: list) -> bool:
        if not self.is_available or not recommendations: return False
        try:
            self.ensure_goal_tables()
            rows = []
            for r in recommendations:
                rows.append({
                    "goal_id": goal_id,
                    "recommendation_type": r.get("recommendation_type", r.get("type", "general")),
                    "title": r.get("title", ""),
                    "description": r.get("description", ""),
                    "priority": r.get("priority", "medium"),
                })
            logger.info(f"[RECOMMENDATIONS BATCH INSERT] goal_id={goal_id} count={len(rows)}")
            self._client.table("goal_recommendations").insert(rows).execute()
            logger.info(f"[RECOMMENDATIONS BATCH INSERT] Done")
            return True
        except Exception as e:
            logger.error(f"Create goal recommendations batch failed: {e}")
            return False

    def delete_goal_recommendations(self, goal_id: str) -> bool:
        if not self.is_available: return False
        try:
            self.ensure_goal_tables()
            self._client.table("goal_recommendations").delete().eq("goal_id", goal_id).execute()
            return True
        except Exception as e:
            logger.error(f"Delete goal recommendations failed: {e}")
            return False

    # =====================================================
    # GOAL INSIGHTS
    # =====================================================

    def get_goal_insights(self, user_id: Optional[str] = None, goal_id: Optional[str] = None) -> list:
        if not self.is_available: return []
        try:
            self.ensure_goal_tables()
            query = self._client.table("goal_insights").select("*")
            if user_id:
                query = query.eq("user_id", user_id)
            if goal_id:
                query = query.eq("goal_id", goal_id)
            resp = query.order("created_at").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal insights failed: {e}")
            return []

    def create_goal_insight(self, user_id: str, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            self.ensure_goal_tables()
            insert_data = {
                "user_id": user_id,
                "goal_id": data.get("goal_id"),
                "category": data.get("category", "general"),
                "title": data.get("title", ""),
                "description": data.get("description", ""),
                "severity": data.get("severity", "info"),
                "data": data.get("data", {}),
            }
            logger.info(f"[INSIGHT INSERT] user_id={user_id} goal_id={insert_data['goal_id']} category={insert_data['category']} title={insert_data['title']}")
            resp = self._client.table("goal_insights").insert(insert_data).execute()
            created = resp.data[0] if resp.data else None
            logger.info(f"[INSIGHT INSERT] Done: id={created.get('id') if created else 'None'}")
            return created
        except Exception as e:
            logger.error(f"Create goal insight failed: {e}")
            return None

    def delete_goal_insights(self, goal_id: str) -> bool:
        if not self.is_available: return False
        try:
            self.ensure_goal_tables()
            self._client.table("goal_insights").delete().eq("goal_id", goal_id).execute()
            return True
        except Exception as e:
            logger.error(f"Delete goal insights failed: {e}")
            return False

    def get_goal_by_id(self, goal_id: str) -> Optional[dict]:
        if not self.is_available: return None
        try:
            resp = self._client.table("goals").select("*").eq("id", goal_id).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Get goal by id failed: {e}")
            return None

    # =====================================================
    # GOAL HEALTH SCORES
    # =====================================================

    def get_goal_health_score(self, goal_id: str) -> Optional[dict]:
        if not self.is_available: return None
        try:
            self.ensure_goal_tables()
            resp = self._client.table("goal_insights").select("*").eq("goal_id", goal_id).eq("category", "health").execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Get health score failed: {e}")
            return None

    def save_goal_health_score(self, goal_id: str, user_id: str, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            self.ensure_goal_tables()
            payload = {
                "goal_id": goal_id,
                "user_id": user_id,
                "category": "health",
                "title": "Goal Health Score",
                "description": f"Overall health score for this goal",
                "severity": "info",
                "data": data,
            }
            logger.info(f"[HEALTH SCORE INSERT] goal_id={goal_id} overall={data.get('overall')}")
            # Delete existing health score first
            self._client.table("goal_insights").delete().eq("goal_id", goal_id).eq("category", "health").execute()
            resp = self._client.table("goal_insights").insert(payload).execute()
            created = resp.data[0] if resp.data else None
            logger.info(f"[HEALTH SCORE INSERT] Done: id={created.get('id') if created else 'None'}")
            return created
        except Exception as e:
            logger.error(f"Save health score failed: {e}")
            return None

    def get_goal_risk_analysis(self, goal_id: str) -> list:
        if not self.is_available: return []
        try:
            self.ensure_goal_tables()
            resp = self._client.table("goal_insights").select("*").eq("goal_id", goal_id).eq("category", "risk").order("created_at").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get risk analysis failed: {e}")
            return []

    def save_goal_risk_analysis(self, goal_id: str, user_id: str, risks: list) -> bool:
        if not self.is_available or not risks: return False
        try:
            self.ensure_goal_tables()
            logger.info(f"[RISK INSERT] goal_id={goal_id} count={len(risks)}")
            self._client.table("goal_insights").delete().eq("goal_id", goal_id).eq("category", "risk").execute()
            rows = []
            for r in risks:
                rows.append({
                    "goal_id": goal_id,
                    "user_id": user_id,
                    "category": "risk",
                    "title": r.get("title", ""),
                    "description": r.get("description", ""),
                    "severity": r.get("severity", "medium"),
                    "data": r.get("data", {}),
                })
            self._client.table("goal_insights").insert(rows).execute()
            logger.info(f"[RISK INSERT] Done: {len(rows)} risks saved")
            return True
        except Exception as e:
            logger.error(f"Save risk analysis failed: {e}")
            return False

    # =====================================================
    # GOAL ROADMAP
    # =====================================================

    def get_goal_roadmap(self, goal_id: str) -> list:
        if not self.is_available: return []
        try:
            self.ensure_goal_tables()
            resp = self._client.table("goal_insights").select("*").eq("goal_id", goal_id).eq("category", "roadmap").order("created_at").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get roadmap failed: {e}")
            return []

    def save_goal_roadmap(self, goal_id: str, user_id: str, milestones: list) -> bool:
        if not self.is_available or not milestones: return False
        try:
            self.ensure_goal_tables()
            logger.info(f"[ROADMAP INSERT] goal_id={goal_id} count={len(milestones)}")
            self._client.table("goal_insights").delete().eq("goal_id", goal_id).eq("category", "roadmap").execute()
            rows = []
            for m in milestones:
                row_data = dict(m.get("data", {}))
                if "year" in m and "year" not in row_data:
                    row_data["year"] = m["year"]
                rows.append({
                    "goal_id": goal_id,
                    "user_id": user_id,
                    "category": "roadmap",
                    "title": m.get("title", ""),
                    "description": m.get("description", ""),
                    "severity": "info",
                    "data": row_data,
                })
            self._client.table("goal_insights").insert(rows).execute()
            logger.info(f"[ROADMAP INSERT] Done: {len(rows)} milestones saved")
            return True
        except Exception as e:
            logger.error(f"Save roadmap failed: {e}")
            return False

    def get_goal_dashboard(self, goal_id: str) -> dict:
        if not self.is_available: return {}
        try:
            self.ensure_goal_tables()
            projections = self.get_goal_projections(goal_id)
            recommendations = self.get_goal_recommendations(goal_id)
            return {"projections": projections, "recommendations": recommendations}
        except Exception as e:
            logger.error(f"Get goal dashboard failed: {e}")
            return {}

    # =====================================================
    # WATCHLIST OPERATIONS
    # =====================================================

    def get_watchlist(self, user_id: str) -> list:
        if not self.is_available:
            return []
        try:
            resp = self._client.table("watchlist_items").select("*").eq("user_id", user_id).order("added_at").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get watchlist failed: {e}")
            return []

    def add_watchlist_item(self, user_id: str, symbol: str, company_name: str = "") -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            data = {"user_id": user_id, "symbol": symbol.upper(), "company_name": company_name}
            resp = self._client.table("watchlist_items").insert(data).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Add watchlist item failed: {e}")
            raise

    def remove_watchlist_item(self, item_id: str) -> bool:
        if not self.is_available:
            return False
        try:
            self._client.table("watchlist_items").delete().eq("id", item_id).execute()
            return True
        except Exception as e:
            logger.error(f"Remove watchlist item failed: {e}")
            return False

    # =====================================================
    # WATCHLIST AI OPERATIONS
    # =====================================================

    def save_watchlist_ai_score(self, user_id: str, symbol: str, data: dict) -> Optional[dict]:
        """Save AI score for a watchlist stock."""
        if not self.is_available: return None
        try:
            row = {
                "user_id": user_id,
                "stock_symbol": symbol.upper(),
                "ai_score": float(data.get("ai_score", 0)),
                "confidence_score": float(data.get("confidence_score", 0)),
                "portfolio_fit_score": float(data.get("portfolio_fit_score", 0)),
                "expected_upside": float(data.get("expected_upside", 0)),
                "risk_score": float(data.get("risk_score", 0)),
                "valuation_score": float(data.get("valuation_score", 0)),
                "growth_score": float(data.get("growth_score", 0)),
                "momentum_score": float(data.get("momentum_score", 0)),
                "sentiment_score": float(data.get("sentiment_score", 0)),
                "recommendation": data.get("recommendation", "HOLD"),
                "recommendation_reason": data.get("recommendation_reason", ""),
            }
            resp = self._client.table("watchlist_ai_scores").insert(row).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Save watchlist AI score failed: {e}")
            return None

    def get_watchlist_ai_scores(self, user_id: str) -> list:
        """Get latest AI scores for all watchlist stocks."""
        if not self.is_available: return []
        try:
            # Get the latest score for each stock using a subquery pattern
            resp = self._client.table("watchlist_ai_scores").select("*").eq("user_id", user_id).order("created_at", desc=True).execute()
            scores = resp.data or []
            # Deduplicate by symbol (keep latest)
            seen = set()
            unique = []
            for s in scores:
                sym = s.get("stock_symbol", "")
                if sym not in seen:
                    seen.add(sym)
                    unique.append(s)
            return unique
        except Exception as e:
            logger.error(f"Get watchlist AI scores failed: {e}")
            return []

    def get_watchlist_ai_score(self, user_id: str, symbol: str) -> Optional[dict]:
        """Get latest AI score for a specific stock."""
        if not self.is_available: return None
        try:
            resp = self._client.table("watchlist_ai_scores").select("*").eq("user_id", user_id).eq("stock_symbol", symbol.upper()).order("created_at", desc=True).limit(1).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Get watchlist AI score failed: {e}")
            return None

    def save_watchlist_alert(self, user_id: str, data: dict) -> Optional[dict]:
        """Save an AI-generated watchlist alert."""
        if not self.is_available: return None
        try:
            row = {
                "user_id": user_id,
                "stock_symbol": data.get("symbol", "").upper(),
                "alert_type": data.get("alert_type", "custom"),
                "alert_title": data.get("title", ""),
                "alert_message": data.get("message", ""),
                "severity": data.get("severity", "medium"),
                "metadata": json.dumps(data.get("metadata", {})),
            }
            resp = self._client.table("watchlist_alerts").insert(row).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Save watchlist alert failed: {e}")
            return None

    def get_watchlist_alerts(self, user_id: str, unread_only: bool = False) -> list:
        """Get alerts for a user."""
        if not self.is_available: return []
        try:
            query = self._client.table("watchlist_alerts").select("*").eq("user_id", user_id).eq("is_dismissed", False)
            if unread_only:
                query = query.eq("is_read", False)
            resp = query.order("created_at", desc=True).limit(20).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get watchlist alerts failed: {e}")
            return []

    def dismiss_watchlist_alert(self, alert_id: str) -> bool:
        if not self.is_available: return False
        try:
            self._client.table("watchlist_alerts").update({"is_dismissed": True}).eq("id", alert_id).execute()
            return True
        except Exception as e:
            logger.error(f"Dismiss watchlist alert failed: {e}")
            return False

    def save_watchlist_recommendation(self, user_id: str, data: dict) -> Optional[dict]:
        """Save a ranked recommendation."""
        if not self.is_available: return None
        try:
            row = {
                "user_id": user_id,
                "stock_symbol": data.get("symbol", "").upper(),
                "reason": data.get("reason", ""),
                "recommendation": data.get("recommendation", "HOLD"),
                "confidence": float(data.get("confidence", 0)),
                "priority_rank": int(data.get("priority_rank", 0)),
                "expected_goal_impact": float(data.get("expected_goal_impact", 0)),
                "expected_diversification_impact": float(data.get("expected_diversification_impact", 0)),
                "expected_risk_impact": float(data.get("expected_risk_impact", 0)),
            }
            resp = self._client.table("watchlist_recommendations").insert(row).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Save watchlist recommendation failed: {e}")
            return None

    def get_watchlist_recommendations(self, user_id: str) -> list:
        """Get ranked recommendations."""
        if not self.is_available: return []
        try:
            resp = self._client.table("watchlist_recommendations").select("*").eq("user_id", user_id).eq("is_active", True).order("priority_rank").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get watchlist recommendations failed: {e}")
            return []

    def save_watchlist_simulation(self, user_id: str, data: dict) -> Optional[dict]:
        """Save a what-if simulation result."""
        if not self.is_available: return None
        try:
            row = {
                "user_id": user_id,
                "stock_symbol": data.get("symbol", "").upper(),
                "investment_amount": float(data.get("amount", 0)),
                "new_diversification_score": float(data.get("new_diversification", 0)),
                "new_risk_score": float(data.get("new_risk", 0)),
                "new_sector_exposure": float(data.get("new_sector_exposure", 0)),
                "new_goal_probability": float(data.get("new_goal_probability", 0)),
                "expected_return": float(data.get("new_return", 0)),
                "sector_impact": json.dumps(data.get("sector_impact", {})),
                "goal_impacts": json.dumps(data.get("goal_impacts", [])),
            }
            resp = self._client.table("watchlist_portfolio_impact").insert(row).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Save watchlist simulation failed: {e}")
            return None

    def get_watchlist_simulations(self, user_id: str, symbol: Optional[str] = None) -> list:
        if not self.is_available: return []
        try:
            query = self._client.table("watchlist_portfolio_impact").select("*").eq("user_id", user_id)
            if symbol:
                query = query.eq("stock_symbol", symbol.upper())
            resp = query.order("created_at", desc=True).limit(10).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get watchlist simulations failed: {e}")
            return []

    def log_watchlist_activity(self, user_id: str, symbol: str, activity_type: str, metadata: dict = None) -> Optional[dict]:
        if not self.is_available: return None
        try:
            row = {
                "user_id": user_id,
                "stock_symbol": symbol.upper(),
                "activity_type": activity_type,
                "metadata": json.dumps(metadata or {}),
            }
            resp = self._client.table("watchlist_activity_log").insert(row).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Log watchlist activity failed: {e}")
            return None

    def save_watchlist_comparison(self, user_id: str, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            row = {
                "user_id": user_id,
                "stock_a": data.get("stock_a", "").upper(),
                "stock_b": data.get("stock_b", "").upper(),
                "winner": data.get("winner", ""),
                "comparison_result": json.dumps(data.get("result", {})),
            }
            resp = self._client.table("watchlist_comparisons").insert(row).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Save watchlist comparison failed: {e}")
            return None

    def save_watchlist_goal_impact(self, user_id: str, symbol: str, goal_id: str, goal_name: str, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            row = {
                "user_id": user_id,
                "stock_symbol": symbol.upper(),
                "goal_id": goal_id,
                "goal_name": goal_name,
                "impact_score": float(data.get("impact", 0)),
                "impact_reason": data.get("reason", ""),
                "impact_type": data.get("impact_type", "neutral"),
                "contribution_amount": float(data.get("contribution_amount", 0)),
            }
            resp = self._client.table("watchlist_goal_impacts").insert(row).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Save watchlist goal impact failed: {e}")
            return None

    def get_watchlist_goal_impacts(self, user_id: str, symbol: str) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("watchlist_goal_impacts").select("*").eq("user_id", user_id).eq("stock_symbol", symbol.upper()).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get watchlist goal impacts failed: {e}")
            return []

    def save_watchlist_alternative(self, user_id: str, original: str, alternative: str, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            row = {
                "user_id": user_id,
                "original_symbol": original.upper(),
                "alternative_symbol": alternative.upper(),
                "reason": data.get("reason", ""),
                "diversification_improvement": float(data.get("diversification_improvement", 0)),
                "goal_contribution_improvement": float(data.get("goal_contribution_improvement", 0)),
                "risk_reduction": float(data.get("risk_reduction", 0)),
            }
            resp = self._client.table("watchlist_alternatives").insert(row).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Save watchlist alternative failed: {e}")
            return None

    # =====================================================
    # AI CONVERSATIONS
    # =====================================================

    def save_conversation_message(self, user_id: str, role: str, content: str, metadata: dict = None) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            data = {
                "user_id": user_id,
                "role": role,
                "content": content,
                "metadata": json.dumps(metadata or {}),
            }
            resp = self._client.table("ai_conversations").insert(data).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Save conversation failed: {e}")
            return None

    def get_conversation_history(self, user_id: str, limit: int = 50) -> list:
        if not self.is_available:
            return []
        try:
            resp = self._client.table("ai_conversations").select("*").eq("user_id", user_id).order("created_at").limit(limit).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get conversation history failed: {e}")
            return []

    # =====================================================
    # USER SETTINGS
    # =====================================================

    def get_user_settings(self, user_id: str) -> Optional[dict]:
        if not self.is_available:
            logger.warning(f"[SVC] get_user_settings: supabase not available for user={user_id}")
            return None
        try:
            logger.info(f"[SVC] get_user_settings: fetching for user={user_id}")
            resp = self._client.table("user_settings").select("*").eq("user_id", user_id).execute()
            result = resp.data[0] if resp.data else None
            logger.info(f"[SVC] get_user_settings: found={result is not None} for user={user_id}")
            return result
        except Exception as e:
            logger.error(f"[SVC] get_user_settings: ERROR for user={user_id}: {e}")
            return None

    def upsert_user_settings(self, user_id: str, settings: dict) -> Optional[dict]:
        if not self.is_available:
            logger.warning(f"[SVC] upsert_user_settings: supabase not available for user={user_id}")
            return None
        try:
            logger.info(f"[SVC] upsert_user_settings: user={user_id} settings={settings}")
            existing = self.get_user_settings(user_id)
            if existing:
                resp = self._client.table("user_settings").update(settings).eq("user_id", user_id).execute()
                logger.info(f"[SVC] upsert_user_settings: updated existing row for user={user_id}")
            else:
                data = {"user_id": user_id, **settings}
                resp = self._client.table("user_settings").insert(data).execute()
                logger.info(f"[SVC] upsert_user_settings: inserted new row for user={user_id}")
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"[SVC] upsert_user_settings: ERROR for user={user_id}: {e}")
            return None

    # =====================================================
    # NOTIFICATION SETTINGS
    # =====================================================

    def get_notification_settings(self, user_id: str) -> Optional[dict]:
        if not self.is_available:
            logger.warning(f"[SVC] get_notification_settings: supabase not available for user={user_id}")
            return None
        try:
            logger.info(f"[SVC] get_notification_settings: fetching for user={user_id}")
            resp = self._client.table("notification_settings").select("*").eq("user_id", user_id).execute()
            result = resp.data[0] if resp.data else None
            logger.info(f"[SVC] get_notification_settings: found={result is not None} for user={user_id}")
            return result
        except Exception as e:
            logger.error(f"[SVC] get_notification_settings: ERROR for user={user_id}: {e}")
            return None

    def upsert_notification_settings(self, user_id: str, settings: dict) -> Optional[dict]:
        if not self.is_available:
            logger.warning(f"[SVC] upsert_notification_settings: supabase not available for user={user_id}")
            return None
        try:
            logger.info(f"[SVC] upsert_notification_settings: user={user_id} settings={settings}")
            existing = self.get_notification_settings(user_id)
            if existing:
                resp = self._client.table("notification_settings").update(settings).eq("user_id", user_id).execute()
                logger.info(f"[SVC] upsert_notification_settings: updated for user={user_id}")
            else:
                data = {"user_id": user_id, **settings}
                resp = self._client.table("notification_settings").insert(data).execute()
                logger.info(f"[SVC] upsert_notification_settings: inserted for user={user_id}")
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"[SVC] upsert_notification_settings: ERROR for user={user_id}: {e}")
            return None

    # =====================================================
    # SECURITY SETTINGS
    # =====================================================

    def get_security_settings(self, user_id: str) -> Optional[dict]:
        if not self.is_available:
            logger.warning(f"[SVC] get_security_settings: supabase not available for user={user_id}")
            return None
        try:
            logger.info(f"[SVC] get_security_settings: fetching for user={user_id}")
            resp = self._client.table("security_settings").select("*").eq("user_id", user_id).execute()
            result = resp.data[0] if resp.data else None
            logger.info(f"[SVC] get_security_settings: found={result is not None} for user={user_id}")
            return result
        except Exception as e:
            logger.error(f"[SVC] get_security_settings: ERROR for user={user_id}: {e}")
            return None

    def upsert_security_settings(self, user_id: str, settings: dict) -> Optional[dict]:
        if not self.is_available:
            logger.warning(f"[SVC] upsert_security_settings: supabase not available for user={user_id}")
            return None
        try:
            logger.info(f"[SVC] upsert_security_settings: user={user_id} settings={settings}")
            existing = self.get_security_settings(user_id)
            if existing:
                resp = self._client.table("security_settings").update(settings).eq("user_id", user_id).execute()
                logger.info(f"[SVC] upsert_security_settings: updated for user={user_id}")
            else:
                data = {"user_id": user_id, **settings}
                resp = self._client.table("security_settings").insert(data).execute()
                logger.info(f"[SVC] upsert_security_settings: inserted for user={user_id}")
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"[SVC] upsert_security_settings: ERROR for user={user_id}: {e}")
            return None

    def get_portfolio_preferences(self, user_id: str) -> Optional[dict]:
        if not self.is_available:
            logger.warning(f"[SVC] get_portfolio_preferences: supabase not available for user={user_id}")
            return None
        try:
            logger.info(f"[SVC] get_portfolio_preferences: fetching for user={user_id}")
            resp = self._client.table("portfolio_preferences").select("*").eq("user_id", user_id).execute()
            result = resp.data[0] if resp.data else None
            logger.info(f"[SVC] get_portfolio_preferences: found={result is not None} for user={user_id}")
            return result
        except Exception as e:
            logger.error(f"[SVC] get_portfolio_preferences: ERROR for user={user_id}: {e}")
            return None

    def upsert_portfolio_preferences(self, user_id: str, prefs: dict) -> Optional[dict]:
        if not self.is_available:
            logger.warning(f"[SVC] upsert_portfolio_preferences: supabase not available for user={user_id}")
            return None
        try:
            logger.info(f"[SVC] upsert_portfolio_preferences: user={user_id} prefs={prefs}")
            existing = self.get_portfolio_preferences(user_id)
            if existing:
                resp = self._client.table("portfolio_preferences").update(prefs).eq("user_id", user_id).execute()
                logger.info(f"[SVC] upsert_portfolio_preferences: updated for user={user_id}")
            else:
                data = {"user_id": user_id, **prefs}
                resp = self._client.table("portfolio_preferences").insert(data).execute()
                logger.info(f"[SVC] upsert_portfolio_preferences: inserted for user={user_id}")
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"[SVC] upsert_portfolio_preferences: ERROR for user={user_id}: {e}")
            return None

    # =====================================================
    # SESSION MANAGEMENT
    # =====================================================

    def get_sessions(self, user_id: str) -> list:
        if not self.is_available:
            return []
        try:
            resp = self._client.auth.admin.list_sessions()
            sessions = []
            for s in (resp or []):
                s_id = getattr(s, "id", None) or getattr(s, "session_id", None)
                sessions.append({
                    "id": s_id,
                    "user_agent": getattr(s, "user_agent", "") or "",
                    "created_at": str(getattr(s, "created_at", "") or ""),
                    "last_active": str(getattr(s, "last_active", "") or ""),
                })
            return sessions
        except Exception as e:
            logger.warning(f"[AUTH] get_sessions failed: {e}")
            return self._get_sessions_rest(user_id)

    def _get_sessions_rest(self, user_id: str) -> list:
        try:
            anon_key = os.getenv("SUPABASE_ANON_KEY", "")
            svc_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
            supabase_url = os.getenv("SUPABASE_URL", "")
            headers = {"apikey": anon_key, "Authorization": f"Bearer {svc_key}"}
            resp = httpx.get(f"{supabase_url}/auth/v1/admin/sessions", headers=headers, params={"user_id": user_id})
            if resp.status_code == 200:
                return resp.json()
            return []
        except Exception as e:
            logger.warning(f"[AUTH] _get_sessions_rest failed: {e}")
            return []

    def delete_session(self, session_id: str) -> bool:
        if not self.is_available:
            return False
        try:
            self._client.auth.admin.delete_session(session_id)
            return True
        except Exception:
            try:
                svc_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
                supabase_url = os.getenv("SUPABASE_URL", "")
                headers = {"apikey": os.getenv("SUPABASE_ANON_KEY", ""), "Authorization": f"Bearer {svc_key}"}
                httpx.delete(f"{supabase_url}/auth/v1/admin/sessions/{session_id}", headers=headers)
                return True
            except Exception:
                return False

    def delete_all_sessions(self, user_id: str) -> bool:
        if not self.is_available:
            return False
        try:
            self._client.auth.admin.sign_out(user_id)
            return True
        except Exception:
            try:
                svc_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
                supabase_url = os.getenv("SUPABASE_URL", "")
                headers = {"apikey": os.getenv("SUPABASE_ANON_KEY", ""), "Authorization": f"Bearer {svc_key}"}
                httpx.delete(f"{supabase_url}/auth/v1/admin/sessions", headers=headers, params={"user_id": user_id})
                return True
            except Exception:
                return False

    # =====================================================
    # AVATAR UPLOAD
    # =====================================================

    def upload_avatar(self, user_id: str, file_bytes: bytes, filename: str) -> Optional[str]:
        if not self.is_available:
            return None
        try:
            # Ensure bucket exists
            try:
                self._client.storage.get_bucket("avatars")
            except Exception:
                self._client.storage.create_bucket("avatars", {"public": True})
            ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "png"
            storage_path = f"avatars/{user_id}.{ext}"
            self._client.storage.from_("avatars").upload(storage_path, file_bytes, {"upsert": "true", "content-type": f"image/{ext}"})
            public_url = f"{os.getenv('SUPABASE_URL', '')}/storage/v1/object/public/avatars/{storage_path}"
            return public_url
        except Exception as e:
            logger.error(f"Upload avatar failed: {e}")
            return None

    # =====================================================
    # GET LATEST USER PORTFOLIO
    # =====================================================

    # =====================================================
    # GOAL INTELLIGENCE ENGINE
    # =====================================================

    # -------------------------------------------------
    # GOAL DEPENDENCIES
    # -------------------------------------------------

    def get_goal_dependencies(self, user_id: str) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("goal_dependencies").select("*, depends_on_goal:depends_on_goal_id(*), goal:goal_id(*)").eq("user_id", user_id).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal dependencies failed: {e}")
            return []

    def create_goal_dependency(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "goal_id": data.get("goal_id", ""),
                "depends_on_goal_id": data.get("depends_on_goal_id", ""),
                "dependency_type": data.get("dependency_type", "sequential"),
                "strength": float(data.get("strength", 1.0)),
            }
            resp = self._client.table("goal_dependencies").insert(insert_data).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Create goal dependency failed: {e}")
            return None

    def delete_goal_dependency(self, dependency_id: str) -> bool:
        if not self.is_available: return False
        try:
            self._client.table("goal_dependencies").delete().eq("id", dependency_id).execute()
            return True
        except Exception as e:
            logger.error(f"Delete goal dependency failed: {e}")
            return False

    # -------------------------------------------------
    # GOAL SIMULATIONS
    # -------------------------------------------------

    def get_goal_simulations(self, goal_id: str) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("goal_simulations").select("*").eq("goal_id", goal_id).order("probability_delta", desc=True).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal simulations failed: {e}")
            return []

    def create_goal_simulation(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "goal_id": data.get("goal_id", ""),
                "simulation_type": data.get("simulation_type", ""),
                "parameter_name": data.get("parameter_name", ""),
                "parameter_value": float(data.get("parameter_value", 0)),
                "original_probability": float(data.get("original_probability", 0)),
                "simulated_probability": float(data.get("simulated_probability", 0)),
                "probability_delta": float(data.get("probability_delta", 0)),
                "projected_corpus": float(data.get("projected_corpus", 0)),
                "description": data.get("description", ""),
            }
            logger.info(f"[INSERT] goal_simulations goal_id={insert_data['goal_id']} type={insert_data['simulation_type']}")
            resp = self._client.table("goal_simulations").insert(insert_data).execute()
            inserted = resp.data[0] if resp.data else None
            if inserted:
                logger.info(f"[INSERT OK] goal_simulations id={inserted.get('id')} goal_id={inserted.get('goal_id')}")
            else:
                logger.error(f"[INSERT FAIL] goal_simulations returned empty data. resp={resp}")
            return inserted
        except Exception as e:
            logger.error(f"[INSERT ERROR] goal_simulations FAILED: {e}", exc_info=True)
            return None

    # -------------------------------------------------
    # MONTE CARLO RESULTS
    # -------------------------------------------------

    def get_monte_carlo_results(self, user_id: str) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("monte_carlo_results").select("*").eq("user_id", user_id).order("created_at", desc=True).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get Monte Carlo results failed: {e}")
            return []

    def get_monte_carlo_by_goal(self, goal_id: str) -> Optional[dict]:
        if not self.is_available: return None
        try:
            resp = self._client.table("monte_carlo_results").select("*").eq("goal_id", goal_id).order("created_at", desc=True).limit(1).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Get Monte Carlo by goal failed: {e}")
            return None

    def create_monte_carlo_result(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "goal_id": data.get("goal_id", ""),
                "simulations_run": int(data.get("simulations_run", 10000)),
                "success_probability": float(data.get("success_probability", 0)),
                "partial_success_probability": float(data.get("partial_success_probability", 0)),
                "failure_probability": float(data.get("failure_probability", 0)),
                "median_outcome": float(data.get("median_outcome", 0)),
                "best_case_outcome": float(data.get("best_case_outcome", 0)),
                "worst_case_outcome": float(data.get("worst_case_outcome", 0)),
                "percentile_10": float(data.get("percentile_10", 0)),
                "percentile_50": float(data.get("percentile_50", 0)),
                "percentile_90": float(data.get("percentile_90", 0)),
                "confidence_level": float(data.get("confidence_level", 0)),
                "std_deviation": float(data.get("std_deviation", 0)),
                "expected_return": float(data.get("expected_return", 0)),
                "volatility": float(data.get("volatility", 0)),
            }
            logger.info(f"[INSERT] monte_carlo_results goal_id={insert_data['goal_id']} sims={insert_data['simulations_run']}")
            resp = self._client.table("monte_carlo_results").insert(insert_data).execute()
            inserted = resp.data[0] if resp.data else None
            if inserted:
                logger.info(f"[INSERT OK] monte_carlo_results id={inserted.get('id')} prob={inserted.get('success_probability')}")
            else:
                logger.error(f"[INSERT FAIL] monte_carlo_results returned empty data. resp={resp}")
            return inserted
        except Exception as e:
            logger.error(f"[INSERT ERROR] monte_carlo_results FAILED: {e}", exc_info=True)
            return None

    # -------------------------------------------------
    # LIFE EVENTS
    # -------------------------------------------------

    def get_life_events(self, user_id: str) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("life_events").select("*").eq("user_id", user_id).eq("is_active", True).order("expected_date").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get life events failed: {e}")
            return []

    def create_life_event(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "goal_id": data.get("goal_id"),
                "event_type": data.get("event_type", ""),
                "event_name": data.get("event_name", ""),
                "expected_date": data.get("expected_date", ""),
                "financial_impact": float(data.get("financial_impact", 0)),
                "impact_type": data.get("impact_type", "positive"),
                "probability_impact": float(data.get("probability_impact", 0)),
                "description": data.get("description", ""),
                "is_active": data.get("is_active", True),
            }
            resp = self._client.table("life_events").insert(insert_data).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Create life event failed: {e}")
            return None

    def update_life_event(self, event_id: str, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            allowed = ("event_type", "event_name", "expected_date", "financial_impact", "impact_type", "probability_impact", "description", "is_active")
            updates = {k: v for k, v in data.items() if k in allowed}
            resp = self._client.table("life_events").update(updates).eq("id", event_id).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Update life event failed: {e}")
            return None

    def delete_life_event(self, event_id: str) -> bool:
        if not self.is_available: return False
        try:
            self._client.table("life_events").delete().eq("id", event_id).execute()
            return True
        except Exception as e:
            logger.error(f"Delete life event failed: {e}")
            return False

    # -------------------------------------------------
    # GOAL OPTIMIZER RESULTS
    # -------------------------------------------------

    def get_latest_optimizer_result(self, user_id: str) -> Optional[dict]:
        if not self.is_available: return None
        try:
            resp = self._client.table("goal_optimizer_results").select("*").eq("user_id", user_id).order("created_at", desc=True).limit(1).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Get latest optimizer result failed: {e}")
            return None

    def get_optimizer_with_allocations(self, user_id: str) -> Optional[dict]:
        if not self.is_available: return None
        try:
            resp = self._client.table("goal_optimizer_results").select("*, allocations:goal_optimizer_allocations(*)").eq("user_id", user_id).order("created_at", desc=True).limit(1).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Get optimizer with allocations failed: {e}")
            return None

    def create_optimizer_result(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "total_available_sip": float(data.get("total_available_sip", 0)),
                "total_required_sip": float(data.get("total_required_sip", 0)),
                "monthly_gap": float(data.get("monthly_gap", 0)),
                "overall_success_score": float(data.get("overall_success_score", 0)),
                "funding_status": data.get("funding_status", "underfunded"),
                "optimization_version": int(data.get("optimization_version", 1)),
                "metadata": data.get("metadata", {}),
            }
            resp = self._client.table("goal_optimizer_results").insert(insert_data).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Create optimizer result failed: {e}")
            return None

    # -------------------------------------------------
    # GOAL OPTIMIZER ALLOCATIONS
    # -------------------------------------------------

    def get_optimizer_allocations(self, optimizer_id: str) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("goal_optimizer_allocations").select("*").eq("optimizer_id", optimizer_id).order("priority_rank").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get optimizer allocations failed: {e}")
            return []

    def create_optimizer_allocation(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "optimizer_id": data.get("optimizer_id", ""),
                "goal_id": data.get("goal_id", ""),
                "priority_rank": int(data.get("priority_rank", 0)),
                "recommended_sip": float(data.get("recommended_sip", 0)),
                "current_sip": float(data.get("current_sip", 0)),
                "sip_adjustment": float(data.get("sip_adjustment", 0)),
                "allocation_percentage": float(data.get("allocation_percentage", 0)),
                "success_probability": float(data.get("success_probability", 0)),
                "delay_suggestion": int(data.get("delay_suggestion", 0)),
                "goal_status": data.get("goal_status", "on_track"),
            }
            resp = self._client.table("goal_optimizer_allocations").insert(insert_data).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Create optimizer allocation failed: {e}")
            return None

    # -------------------------------------------------
    # GOAL STRESS TESTS
    # -------------------------------------------------

    def get_goal_stress_tests(self, goal_id: str) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("goal_stress_tests").select("*").eq("goal_id", goal_id).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal stress tests failed: {e}")
            return []

    def create_goal_stress_test(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "goal_id": data.get("goal_id", ""),
                "scenario_name": data.get("scenario_name", ""),
                "scenario_description": data.get("scenario_description", ""),
                "market_decline_pct": float(data.get("market_decline_pct", 0)),
                "inflation_shock_pct": float(data.get("inflation_shock_pct", 0)),
                "return_reduction_pct": float(data.get("return_reduction_pct", 0)),
                "original_probability": float(data.get("original_probability", 0)),
                "stressed_probability": float(data.get("stressed_probability", 0)),
                "impact_difference": float(data.get("impact_difference", 0)),
                "projected_corpus": float(data.get("projected_corpus", 0)),
                "stressed_corpus": float(data.get("stressed_corpus", 0)),
                "recovery_sip_required": float(data.get("recovery_sip_required", 0)),
                "severity": data.get("severity", "medium"),
            }
            logger.info(f"[INSERT] goal_stress_tests goal_id={insert_data['goal_id']} scenario={insert_data['scenario_name']}")
            resp = self._client.table("goal_stress_tests").insert(insert_data).execute()
            inserted = resp.data[0] if resp.data else None
            if inserted:
                logger.info(f"[INSERT OK] goal_stress_tests id={inserted.get('id')}")
            else:
                logger.error(f"[INSERT FAIL] goal_stress_tests returned empty data. resp={resp}")
            return inserted
        except Exception as e:
            logger.error(f"[INSERT ERROR] goal_stress_tests FAILED: {e}", exc_info=True)
            return None

    # -------------------------------------------------
    # AI GOAL COACH
    # -------------------------------------------------

    def get_ai_coach_by_goal(self, goal_id: str) -> Optional[dict]:
        if not self.is_available: return None
        try:
            resp = self._client.table("ai_goal_coach").select("*").eq("goal_id", goal_id).eq("is_active", True).order("created_at", desc=True).limit(1).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Get AI coach by goal failed: {e}")
            return None

    def get_ai_coach_summary(self, user_id: str, limit: int = 3) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("ai_goal_coach").select("*, goal:goals(*)").eq("user_id", user_id).eq("is_active", True).order("impact_score", desc=True).limit(limit).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get AI coach summary failed: {e}")
            return []

    def create_or_update_ai_coach(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "goal_id": data.get("goal_id", ""),
                "current_probability": float(data.get("current_probability", 0)),
                "target_probability": float(data.get("target_probability", 80)),
                "recommended_sip_increase": float(data.get("recommended_sip_increase", 0)),
                "recommended_goal_delay": int(data.get("recommended_goal_delay", 0)),
                "recommended_allocation_changes": data.get("recommended_allocation_changes", {}),
                "coach_message": data.get("coach_message", ""),
                "action_priority": int(data.get("action_priority", 1)),
                "impact_score": float(data.get("impact_score", 0)),
                "confidence_score": float(data.get("confidence_score", 0)),
                "is_active": data.get("is_active", True),
            }
            # Deactivate existing active coach for this goal
            logger.info(f"[INSERT] ai_goal_coach goal_id={insert_data['goal_id']} (deactivating old first)")
            self._client.table("ai_goal_coach").update({"is_active": False}).eq("goal_id", data["goal_id"]).eq("is_active", True).execute()
            resp = self._client.table("ai_goal_coach").insert(insert_data).execute()
            inserted = resp.data[0] if resp.data else None
            if inserted:
                logger.info(f"[INSERT OK] ai_goal_coach id={inserted.get('id')}")
            else:
                logger.error(f"[INSERT FAIL] ai_goal_coach returned empty data. resp={resp}")
            return inserted
        except Exception as e:
            logger.error(f"[INSERT ERROR] ai_goal_coach FAILED: {e}", exc_info=True)
            return None

    # -------------------------------------------------
    # GOAL ALERTS
    # -------------------------------------------------

    def get_goal_alerts(self, user_id: str) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("goal_alerts").select("*").eq("user_id", user_id).eq("is_dismissed", False).order("created_at", desc=True).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal alerts failed: {e}")
            return []

    def create_goal_alert(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "goal_id": data.get("goal_id"),
                "alert_type": data.get("alert_type", ""),
                "severity": data.get("severity", "medium"),
                "title": data.get("title", ""),
                "description": data.get("description", ""),
                "metric_name": data.get("metric_name", ""),
                "metric_value": float(data.get("metric_value", 0)),
                "threshold_value": float(data.get("threshold_value", 0)),
                "impact_description": data.get("impact_description", ""),
                "suggested_action": data.get("suggested_action", ""),
            }
            logger.info(f"[INSERT] goal_alerts goal_id={insert_data.get('goal_id')} type={insert_data['alert_type']} title={insert_data['title'][:50]}")
            resp = self._client.table("goal_alerts").insert(insert_data).execute()
            inserted = resp.data[0] if resp.data else None
            if inserted:
                logger.info(f"[INSERT OK] goal_alerts id={inserted.get('id')}")
            else:
                logger.error(f"[INSERT FAIL] goal_alerts returned empty data. resp={resp}")
            return inserted
        except Exception as e:
            logger.error(f"[INSERT ERROR] goal_alerts FAILED: {e}", exc_info=True)
            return None

    def dismiss_goal_alert(self, alert_id: str) -> bool:
        if not self.is_available: return False
        try:
            self._client.table("goal_alerts").update({"is_dismissed": True}).eq("id", alert_id).execute()
            return True
        except Exception as e:
            logger.error(f"Dismiss goal alert failed: {e}")
            return False

    def mark_goal_alert_read(self, alert_id: str) -> bool:
        if not self.is_available: return False
        try:
            self._client.table("goal_alerts").update({"is_read": True}).eq("id", alert_id).execute()
            return True
        except Exception as e:
            logger.error(f"Mark goal alert read failed: {e}")
            return False

    # -------------------------------------------------
    # GOAL MILESTONES
    # -------------------------------------------------

    def get_goal_milestones(self, goal_id: str) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("goal_milestones").select("*").eq("goal_id", goal_id).order("milestone_percentage").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal milestones failed: {e}")
            return []

    def create_goal_milestone(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "goal_id": data.get("goal_id", ""),
                "milestone_type": data.get("milestone_type", "progress"),
                "milestone_percentage": float(data.get("milestone_percentage", 0)),
                "milestone_label": data.get("milestone_label", ""),
                "is_achieved": data.get("is_achieved", False),
                "achieved_date": data.get("achieved_date"),
                "description": data.get("description", ""),
            }
            logger.info(f"[INSERT] goal_milestones goal_id={insert_data['goal_id']} pct={insert_data['milestone_percentage']} label={insert_data['milestone_label']}")
            resp = self._client.table("goal_milestones").insert(insert_data).execute()
            inserted = resp.data[0] if resp.data else None
            if inserted:
                logger.info(f"[INSERT OK] goal_milestones id={inserted.get('id')}")
            else:
                logger.error(f"[INSERT FAIL] goal_milestones returned empty data. resp={resp}")
            return inserted
        except Exception as e:
            logger.error(f"[INSERT ERROR] goal_milestones FAILED: {e}", exc_info=True)
            return None

    # -------------------------------------------------
    # GOAL ACTIVITY LOG
    # -------------------------------------------------

    def get_goal_activity_log(self, goal_id: str, limit: int = 50) -> list:
        if not self.is_available: return []
        try:
            resp = self._client.table("goal_activity_log").select("*").eq("goal_id", goal_id).order("created_at", desc=True).limit(limit).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal activity log failed: {e}")
            return []

    def create_goal_activity(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "goal_id": data.get("goal_id"),
                "activity_type": data.get("activity_type", ""),
                "activity_label": data.get("activity_label", ""),
                "description": data.get("description", ""),
                "metadata": data.get("metadata", {}),
                "old_value": data.get("old_value", ""),
                "new_value": data.get("new_value", ""),
            }
            logger.info(f"[INSERT] goal_activity_log goal_id={insert_data.get('goal_id')} type={insert_data['activity_type']}")
            resp = self._client.table("goal_activity_log").insert(insert_data).execute()
            inserted = resp.data[0] if resp.data else None
            if inserted:
                logger.info(f"[INSERT OK] goal_activity_log id={inserted.get('id')}")
            else:
                logger.error(f"[INSERT FAIL] goal_activity_log returned empty data. resp={resp}")
            return inserted
        except Exception as e:
            logger.error(f"[INSERT ERROR] goal_activity_log FAILED: {e}", exc_info=True)
            return None

    # -------------------------------------------------
    # GOAL HEALTH HISTORY
    # -------------------------------------------------

    def get_goal_health_history(self, user_id: str, goal_id: Optional[str] = None, limit: int = 12) -> list:
        if not self.is_available: return []
        try:
            query = self._client.table("goal_health_history").select("*")
            if user_id:
                query = query.eq("user_id", user_id)
            if goal_id:
                query = query.eq("goal_id", goal_id)
            elif user_id:
                query = query.is_("goal_id", None)
            resp = query.order("snapshot_date", desc=True).limit(limit).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get goal health history failed: {e}")
            return []

    def create_goal_health_snapshot(self, data: dict) -> Optional[dict]:
        if not self.is_available: return None
        try:
            insert_data = {
                "user_id": data.get("user_id", ""),
                "goal_id": data.get("goal_id"),
                "overall_score": float(data.get("overall_score", 0)),
                "savings_rate": float(data.get("savings_rate", 0)),
                "sip_consistency": float(data.get("sip_consistency", 0)),
                "goal_progress": float(data.get("goal_progress", 0)),
                "diversification": float(data.get("diversification", 0)),
                "risk_alignment": float(data.get("risk_alignment", 0)),
                "inflation_readiness": float(data.get("inflation_readiness", 0)),
                "breakdown": data.get("breakdown", {}),
                "snapshot_date": data.get("snapshot_date"),
            }
            logger.info(f"[INSERT] goal_health_history goal_id={insert_data.get('goal_id')} score={insert_data['overall_score']}")
            resp = self._client.table("goal_health_history").insert(insert_data).execute()
            inserted = resp.data[0] if resp.data else None
            if inserted:
                logger.info(f"[INSERT OK] goal_health_history id={inserted.get('id')}")
            else:
                logger.error(f"[INSERT FAIL] goal_health_history returned empty data. resp={resp}")
            return inserted
        except Exception as e:
            logger.error(f"[INSERT ERROR] goal_health_history FAILED: {e}", exc_info=True)
            return None

    # -------------------------------------------------
    # GET LATEST USER PORTFOLIO
    # -------------------------------------------------

    def get_latest_user_portfolio(self, user_id: str) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            resp = self._client.table("portfolios").select("*").eq("user_id", user_id).order("created_at", desc=True).limit(1).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Get latest portfolio failed: {e}")
            return None

    # =====================================================
    # PORTFOLIO VALUE UPDATE
    # =====================================================

    def update_portfolio_totals(self, portfolio_id: str) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            holdings = self._client.table("holdings").select("quantity,avg_price").eq("portfolio_id", portfolio_id).execute()
            total_invested = sum(float(h["quantity"]) * float(h["avg_price"]) for h in (holdings.data or []))
            resp = self._client.table("portfolios").update({
                "total_invested": total_invested,
                "total_value": total_invested,
            }).eq("id", portfolio_id).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Update portfolio totals failed: {e}")
            return None


    # =====================================================
    # RISK REPORTS
    # =====================================================

    def save_risk_report(self, portfolio_id: str, user_id: str, data: dict) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            row = {
                "portfolio_id": portfolio_id,
                "user_id": user_id,
                "risk_score": data.get("risk_score"),
                "health_score": data.get("health_score"),
                "crash_probability": data.get("crash_risk", data.get("crash_probability")),
                "diversification_score": data.get("diversification_score"),
                "total_value": data.get("total_value", 0),
                "total_invested": data.get("total_invested", 0),
                "total_pnl": data.get("total_pnl", 0),
                "top_holding": data.get("top_holding", ""),
                "sector_exposure": json.dumps(data.get("sector_exposure", {})),
                "strengths": json.dumps(data.get("strengths", [])),
                "weaknesses": json.dumps(data.get("weaknesses", [])),
                "recommendations": json.dumps(data.get("recommendations", [])),
                "ai_confidence": data.get("ai_confidence", 0),
                "holdings_analyzed": data.get("holdings_analyzed", 0),
                "status": data.get("status", "completed"),
                "portfolio_beta": data.get("portfolio_beta"),
                "portfolio_volatility": data.get("portfolio_volatility"),
                "sharpe_ratio": data.get("sharpe_ratio"),
                "crash_risk": data.get("crash_risk", data.get("crash_probability")),
                "sector_allocation": json.dumps(data.get("sector_exposure", {})),
                "top_risks": json.dumps(data.get("top_risks", [])),
                "top_strengths": json.dumps(data.get("top_strengths", [])),
                "holdings_data": json.dumps(data.get("holdings_data", [])),
                "risk_breakdown": json.dumps(data.get("risk_breakdown", {})),
                "trust_breakdown": json.dumps(data.get("trust_breakdown", {})),
                "market_cap_allocation": json.dumps(data.get("market_cap_allocation", {})),
                "expected_return": data.get("expected_return"),
            }
            resp = self._client.table("risk_reports").insert(row).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Save risk report failed: {e}")
            raise

    def get_risk_report(self, portfolio_id: str) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            resp = self._client.table("risk_reports").select("*").eq("portfolio_id", portfolio_id).order("created_at", desc=True).limit(1).execute()
            if resp.data:
                return resp.data[0]
            return None
        except Exception as e:
            logger.error(f"Get risk report failed: {e}")
            return None

    def get_risk_breakdown(self, portfolio_id: str) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            resp = self._client.table("risk_reports").select("risk_breakdown,trust_breakdown").eq("portfolio_id", portfolio_id).order("created_at", desc=True).limit(1).execute()
            if resp.data and resp.data[0]:
                return resp.data[0]
            return None
        except Exception as e:
            logger.error(f"Get risk breakdown failed: {e}")
            return None

    # =====================================================
    # TRUST REPORTS
    # =====================================================

    def save_trust_report(self, portfolio_id: str, user_id: str, data: dict) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            row = {
                "portfolio_id": portfolio_id,
                "user_id": user_id,
                "trust_score": data.get("trust_score"),
                "risk_score": data.get("risk_score"),
                "diversification_score": data.get("diversification_score"),
                "health_score": data.get("health_score"),
                "total_value": data.get("total_value", 0),
                "total_invested": data.get("total_invested", 0),
                "crash_probability": data.get("crash_risk", data.get("crash_probability")),
                "status": data.get("status", "completed"),
                "portfolio_beta": data.get("portfolio_beta"),
                "portfolio_volatility": data.get("portfolio_volatility"),
                "sharpe_ratio": data.get("sharpe_ratio"),
                "crash_risk": data.get("crash_risk", data.get("crash_probability")),
                "sector_allocation": json.dumps(data.get("sector_exposure", {})),
                "holdings_data": json.dumps(data.get("holdings_data", [])),
            }
            resp = self._client.table("trust_reports").insert(row).execute()
            return resp.data[0] if resp.data else None
        except Exception as e:
            logger.error(f"Save trust report failed: {e}")
            raise

    def get_trust_report(self, portfolio_id: str) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            resp = self._client.table("trust_reports").select("*").eq("portfolio_id", portfolio_id).order("created_at", desc=True).limit(1).execute()
            if resp.data:
                return resp.data[0]
            return None
        except Exception as e:
            logger.error(f"Get trust report failed: {e}")
            return None


    # =====================================================
    # AI DOCTOR — REPORTS
    # =====================================================

    def save_doctor_report(self, user_id: str, data: dict) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            row = {
                "user_id": user_id,
                "health_score": data.get("health_score"),
                "risk_score": data.get("risk_score"),
                "diversification_score": data.get("diversification_score"),
                "crash_survival_score": data.get("crash_survival_score"),
                "goal_readiness_score": data.get("goal_readiness_score"),
                "financial_freedom_score": data.get("financial_freedom_score"),
                "portfolio_grade": data.get("portfolio_grade", "C"),
                "diagnosis_summary": json.dumps(data.get("diagnosis_summary", {})),
            }
            logger.info(f"[DOCTOR REPORT INSERT] user_id={user_id}")
            # Delete existing report first
            self._client.table("ai_doctor_reports").delete().eq("user_id", user_id).execute()
            resp = self._client.table("ai_doctor_reports").insert(row).execute()
            created = resp.data[0] if resp.data else None
            logger.info(f"[DOCTOR REPORT INSERT] Done: id={created.get('id') if created else 'None'}")
            return created
        except Exception as e:
            logger.error(f"Save doctor report failed: {e}")
            return None

    def get_doctor_report(self, user_id: str) -> Optional[dict]:
        if not self.is_available:
            return None
        try:
            resp = self._client.table("ai_doctor_reports").select("*").eq("user_id", user_id).order("generated_at", desc=True).limit(1).execute()
            if resp.data:
                report = resp.data[0]
                if isinstance(report.get("diagnosis_summary"), str):
                    try:
                        report["diagnosis_summary"] = json.loads(report["diagnosis_summary"])
                    except:
                        pass
                return report
            return None
        except Exception as e:
            logger.error(f"Get doctor report failed: {e}")
            return None

    # =====================================================
    # AI DOCTOR — DISEASES
    # =====================================================

    def save_doctor_diseases_batch(self, report_id: str, diseases: list) -> bool:
        if not self.is_available or not diseases:
            return False
        try:
            logger.info(f"[DOCTOR DISEASES INSERT] report_id={report_id} count={len(diseases)}")
            self._client.table("ai_doctor_diseases").delete().eq("report_id", report_id).execute()
            rows = []
            for d in diseases:
                rows.append({
                    "report_id": report_id,
                    "disease_name": d.get("disease_name", ""),
                    "severity": d.get("severity", "medium"),
                    "description": d.get("description", ""),
                    "impact": d.get("impact", ""),
                    "prescription": d.get("prescription", ""),
                })
            self._client.table("ai_doctor_diseases").insert(rows).execute()
            logger.info(f"[DOCTOR DISEASES INSERT] Done: {len(rows)} diseases saved")
            return True
        except Exception as e:
            logger.error(f"Save doctor diseases batch failed: {e}")
            return False

    def get_doctor_diseases(self, report_id: str) -> list:
        if not self.is_available:
            return []
        try:
            resp = self._client.table("ai_doctor_diseases").select("*").eq("report_id", report_id).order("created_at").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get doctor diseases failed: {e}")
            return []

    # =====================================================
    # AI DOCTOR — PRESCRIPTIONS
    # =====================================================

    def save_doctor_prescriptions_batch(self, report_id: str, prescriptions: list) -> bool:
        if not self.is_available or not prescriptions:
            return False
        try:
            logger.info(f"[DOCTOR PRESCRIPTIONS INSERT] report_id={report_id} count={len(prescriptions)}")
            self._client.table("ai_doctor_prescriptions").delete().eq("report_id", report_id).execute()
            rows = []
            for p in prescriptions:
                rows.append({
                    "report_id": report_id,
                    "priority": p.get("priority", "medium"),
                    "title": p.get("title", ""),
                    "description": p.get("description", ""),
                    "expected_health_improvement": p.get("expected_health_improvement", 0),
                    "expected_risk_reduction": p.get("expected_risk_reduction", 0),
                    "expected_goal_improvement": p.get("expected_goal_improvement", 0),
                })
            self._client.table("ai_doctor_prescriptions").insert(rows).execute()
            logger.info(f"[DOCTOR PRESCRIPTIONS INSERT] Done: {len(rows)} prescriptions saved")
            return True
        except Exception as e:
            logger.error(f"Save doctor prescriptions batch failed: {e}")
            return False

    def get_doctor_prescriptions(self, report_id: str) -> list:
        if not self.is_available:
            return []
        try:
            resp = self._client.table("ai_doctor_prescriptions").select("*").eq("report_id", report_id).order("created_at").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get doctor prescriptions failed: {e}")
            return []

    # =====================================================
    # AI DOCTOR — STRESS TESTS
    # =====================================================

    def save_doctor_stress_tests_batch(self, report_id: str, stress_tests: list) -> bool:
        if not self.is_available or not stress_tests:
            return False
        try:
            logger.info(f"[DOCTOR STRESS TESTS INSERT] report_id={report_id} count={len(stress_tests)}")
            self._client.table("ai_doctor_stress_tests").delete().eq("report_id", report_id).execute()
            rows = []
            for s in stress_tests:
                rows.append({
                    "report_id": report_id,
                    "scenario_name": s.get("scenario_name", ""),
                    "market_change": s.get("market_change", 0),
                    "current_value": s.get("current_value", 0),
                    "projected_value": s.get("projected_value", 0),
                    "loss_amount": s.get("loss_amount", 0),
                    "loss_percentage": s.get("loss_percentage", 0),
                })
            self._client.table("ai_doctor_stress_tests").insert(rows).execute()
            logger.info(f"[DOCTOR STRESS TESTS INSERT] Done: {len(rows)} stress tests saved")
            return True
        except Exception as e:
            logger.error(f"Save doctor stress tests batch failed: {e}")
            return False

    def get_doctor_stress_tests(self, report_id: str) -> list:
        if not self.is_available:
            return []
        try:
            resp = self._client.table("ai_doctor_stress_tests").select("*").eq("report_id", report_id).order("created_at").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get doctor stress tests failed: {e}")
            return []

    # =====================================================
    # AI DOCTOR — GOAL HEALTH
    # =====================================================

    def save_doctor_goal_health_batch(self, user_id: str, goal_health: list) -> bool:
        if not self.is_available or not goal_health:
            return False
        try:
            logger.info(f"[DOCTOR GOAL HEALTH INSERT] user_id={user_id} count={len(goal_health)}")
            self._client.table("ai_doctor_goal_health").delete().eq("user_id", user_id).execute()
            rows = []
            for g in goal_health:
                rows.append({
                    "user_id": user_id,
                    "goal_id": g.get("goal_id", ""),
                    "probability": g.get("probability", 0),
                    "shortfall": g.get("shortfall", 0),
                    "required_sip": g.get("required_sip", 0),
                    "recommended_sip": g.get("recommended_sip", 0),
                    "health_status": g.get("health_status", "at_risk"),
                })
            self._client.table("ai_doctor_goal_health").insert(rows).execute()
            logger.info(f"[DOCTOR GOAL HEALTH INSERT] Done: {len(rows)} goal health records saved")
            return True
        except Exception as e:
            logger.error(f"Save doctor goal health batch failed: {e}")
            return False

    def get_doctor_goal_health(self, user_id: str) -> list:
        if not self.is_available:
            return []
        try:
            resp = self._client.table("ai_doctor_goal_health").select("*").eq("user_id", user_id).order("created_at").execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get doctor goal health failed: {e}")
            return []

    # =====================================================
    # AI DOCTOR — ALERTS
    # =====================================================

    def save_doctor_alerts_batch(self, user_id: str, alerts: list) -> bool:
        if not self.is_available or not alerts:
            return False
        try:
            logger.info(f"[DOCTOR ALERTS INSERT] user_id={user_id} count={len(alerts)}")
            self._client.table("ai_doctor_alerts").delete().eq("user_id", user_id).execute()
            rows = []
            for a in alerts:
                rows.append({
                    "user_id": user_id,
                    "severity": a.get("severity", "info"),
                    "category": a.get("category", "general"),
                    "title": a.get("title", ""),
                    "description": a.get("description", ""),
                    "is_read": a.get("is_read", False),
                })
            self._client.table("ai_doctor_alerts").insert(rows).execute()
            logger.info(f"[DOCTOR ALERTS INSERT] Done: {len(rows)} alerts saved")
            return True
        except Exception as e:
            logger.error(f"Save doctor alerts batch failed: {e}")
            return False

    def get_doctor_alerts(self, user_id: str) -> list:
        if not self.is_available:
            return []
        try:
            resp = self._client.table("ai_doctor_alerts").select("*").eq("user_id", user_id).order("created_at", desc=True).execute()
            return resp.data or []
        except Exception as e:
            logger.error(f"Get doctor alerts failed: {e}")
            return []


# Singleton instance
supabase_service = SupabaseService()
