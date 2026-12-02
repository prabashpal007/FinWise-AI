CREATE TABLE achievements (
	name VARCHAR(80) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE achievements FROM PUBLIC, anon, authenticated;

CREATE TABLE deleted_identities (
	digest VARCHAR(64) NOT NULL, 
	PRIMARY KEY (digest)
);

ALTER TABLE deleted_identities ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE deleted_identities FROM PUBLIC, anon, authenticated;

CREATE TABLE learning_modules (
	name VARCHAR(80) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

ALTER TABLE learning_modules ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE learning_modules FROM PUBLIC, anon, authenticated;

CREATE TABLE model_versions (
	version VARCHAR(80) NOT NULL, 
	provenance VARCHAR(120) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (version)
);

ALTER TABLE model_versions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE model_versions FROM PUBLIC, anon, authenticated;

CREATE TABLE profiles (
	role VARCHAR(12) NOT NULL, 
	age_range VARCHAR(12) NOT NULL, 
	language VARCHAR(12) NOT NULL, 
	knowledge_level VARCHAR(16) NOT NULL, 
	consent BOOLEAN NOT NULL, 
	external_ai BOOLEAN NOT NULL, 
	onboarded BOOLEAN NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id)
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE profiles FROM PUBLIC, anon, authenticated;

CREATE TABLE allowances (
	amount_minor BIGINT NOT NULL, 
	frequency VARCHAR(8) NOT NULL, 
	next_date DATE NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id), 
	CHECK (amount_minor >= 0), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_allowances_user_id ON allowances (user_id);

ALTER TABLE allowances ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE allowances FROM PUBLIC, anon, authenticated;

CREATE TABLE audit_events (
	action VARCHAR(32) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_audit_events_user_id ON audit_events (user_id);

ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE audit_events FROM PUBLIC, anon, authenticated;

CREATE TABLE budgets (
	category VARCHAR(40) NOT NULL, 
	amount_minor BIGINT NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id, category), 
	CHECK (amount_minor >= 0), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_budgets_user_id ON budgets (user_id);

ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE budgets FROM PUBLIC, anon, authenticated;

CREATE TABLE categories (
	name VARCHAR(40) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id, name), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_categories_user_id ON categories (user_id);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE categories FROM PUBLIC, anon, authenticated;

CREATE TABLE challenges (
	user_id VARCHAR(36) NOT NULL, 
	title VARCHAR(160) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_challenges_user_id ON challenges (user_id);

ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE challenges FROM PUBLIC, anon, authenticated;

CREATE TABLE chat_sessions (
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_chat_sessions_user_id ON chat_sessions (user_id);

ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE chat_sessions FROM PUBLIC, anon, authenticated;

CREATE TABLE consent_records (
	scope VARCHAR(32) NOT NULL, 
	granted BOOLEAN NOT NULL, 
	version VARCHAR(12) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_consent_records_user_id ON consent_records (user_id);

ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE consent_records FROM PUBLIC, anon, authenticated;

CREATE TABLE expense_groups (
	user_id VARCHAR(36) NOT NULL, 
	name VARCHAR(80) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_expense_groups_user_id ON expense_groups (user_id);

ALTER TABLE expense_groups ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE expense_groups FROM PUBLIC, anon, authenticated;

CREATE TABLE forecast_runs (
	report JSON NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_forecast_runs_user_id ON forecast_runs (user_id);

ALTER TABLE forecast_runs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE forecast_runs FROM PUBLIC, anon, authenticated;

CREATE TABLE guardian_links (
	student_id VARCHAR(36) NOT NULL, 
	guardian_id VARCHAR(36), 
	code_hash VARCHAR(64), 
	expires TIMESTAMP WITH TIME ZONE NOT NULL, 
	summary BOOLEAN NOT NULL, 
	challenges BOOLEAN NOT NULL, 
	allowance BOOLEAN NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(student_id) REFERENCES profiles (id) ON DELETE CASCADE, 
	FOREIGN KEY(guardian_id) REFERENCES profiles (id) ON DELETE CASCADE, 
	UNIQUE (code_hash)
);

CREATE INDEX ix_guardian_links_guardian_id ON guardian_links (guardian_id);

CREATE INDEX ix_guardian_links_student_id ON guardian_links (student_id);

ALTER TABLE guardian_links ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE guardian_links FROM PUBLIC, anon, authenticated;

CREATE TABLE lessons (
	module_id VARCHAR(36) NOT NULL, 
	title VARCHAR(120) NOT NULL, 
	explanation VARCHAR(800) NOT NULL, 
	example VARCHAR(800) NOT NULL, 
	activity VARCHAR(500) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(module_id) REFERENCES learning_modules (id) ON DELETE CASCADE
);

CREATE INDEX ix_lessons_module_id ON lessons (module_id);

ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE lessons FROM PUBLIC, anon, authenticated;

CREATE TABLE savings_goals (
	name VARCHAR(100) NOT NULL, 
	target_minor BIGINT NOT NULL, 
	target_date DATE NOT NULL, 
	priority VARCHAR(8) NOT NULL, 
	icon VARCHAR(32) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CHECK (target_minor > 0), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_savings_goals_user_id ON savings_goals (user_id);

ALTER TABLE savings_goals ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE savings_goals FROM PUBLIC, anon, authenticated;

CREATE TABLE transactions (
	amount_minor BIGINT NOT NULL, 
	kind VARCHAR(7) NOT NULL, 
	category VARCHAR(40) NOT NULL, 
	description VARCHAR(240) NOT NULL, 
	occurred_on DATE NOT NULL, 
	recurring VARCHAR(8) NOT NULL, 
	series_key VARCHAR(80), 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CHECK (amount_minor > 0), 
	CHECK (kind IN ('income','expense')), 
	UNIQUE (series_key), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_ledger_owner_day ON transactions (user_id, occurred_on);

CREATE INDEX ix_transactions_user_id ON transactions (user_id);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE transactions FROM PUBLIC, anon, authenticated;

CREATE TABLE user_achievements (
	user_id VARCHAR(36) NOT NULL, 
	achievement_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id, achievement_id), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE, 
	FOREIGN KEY(achievement_id) REFERENCES achievements (id) ON DELETE CASCADE
);

CREATE INDEX ix_user_achievements_achievement_id ON user_achievements (achievement_id);

CREATE INDEX ix_user_achievements_user_id ON user_achievements (user_id);

ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE user_achievements FROM PUBLIC, anon, authenticated;

CREATE TABLE user_preferences (
	expense_categories JSON NOT NULL, 
	savings_interest VARCHAR(100) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_user_preferences_user_id ON user_preferences (user_id);

ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE user_preferences FROM PUBLIC, anon, authenticated;

CREATE TABLE chat_messages (
	session_id VARCHAR(36) NOT NULL, 
	role VARCHAR(12) NOT NULL, 
	content VARCHAR(3200) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(session_id) REFERENCES chat_sessions (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_chat_messages_session_id ON chat_messages (session_id);

CREATE INDEX ix_chat_messages_user_id ON chat_messages (user_id);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE chat_messages FROM PUBLIC, anon, authenticated;

CREATE TABLE financial_insights (
	transaction_id VARCHAR(36) NOT NULL, 
	dismissed BOOLEAN NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id, transaction_id), 
	FOREIGN KEY(transaction_id) REFERENCES transactions (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_financial_insights_user_id ON financial_insights (user_id);

ALTER TABLE financial_insights ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE financial_insights FROM PUBLIC, anon, authenticated;

CREATE TABLE group_members (
	group_id VARCHAR(36) NOT NULL, 
	name VARCHAR(64) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(group_id) REFERENCES expense_groups (id) ON DELETE CASCADE
);

CREATE INDEX ix_group_members_group_id ON group_members (group_id);

ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE group_members FROM PUBLIC, anon, authenticated;

CREATE TABLE learning_progress (
	user_id VARCHAR(36) NOT NULL, 
	lesson_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id, lesson_id), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE, 
	FOREIGN KEY(lesson_id) REFERENCES lessons (id) ON DELETE CASCADE
);

CREATE INDEX ix_learning_progress_lesson_id ON learning_progress (lesson_id);

CREATE INDEX ix_learning_progress_user_id ON learning_progress (user_id);

ALTER TABLE learning_progress ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE learning_progress FROM PUBLIC, anon, authenticated;

CREATE TABLE quizzes (
	lesson_id VARCHAR(36) NOT NULL, 
	question VARCHAR(400) NOT NULL, 
	options JSON NOT NULL, 
	answer INTEGER NOT NULL, 
	feedback VARCHAR(500) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (lesson_id), 
	FOREIGN KEY(lesson_id) REFERENCES lessons (id) ON DELETE CASCADE
);

ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE quizzes FROM PUBLIC, anon, authenticated;

CREATE TABLE savings_allocations (
	goal_id VARCHAR(36) NOT NULL, 
	amount_minor BIGINT NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CHECK (amount_minor > 0), 
	FOREIGN KEY(goal_id) REFERENCES savings_goals (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE
);

CREATE INDEX ix_savings_allocations_goal_id ON savings_allocations (goal_id);

CREATE INDEX ix_savings_allocations_user_id ON savings_allocations (user_id);

ALTER TABLE savings_allocations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE savings_allocations FROM PUBLIC, anon, authenticated;

CREATE TABLE group_expenses (
	group_id VARCHAR(36) NOT NULL, 
	payer_id VARCHAR(36) NOT NULL, 
	amount_minor INTEGER NOT NULL, 
	description VARCHAR(160) NOT NULL, 
	method VARCHAR(12) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(group_id) REFERENCES expense_groups (id) ON DELETE CASCADE, 
	FOREIGN KEY(payer_id) REFERENCES group_members (id) ON DELETE CASCADE
);

CREATE INDEX ix_group_expenses_group_id ON group_expenses (group_id);

CREATE INDEX ix_group_expenses_payer_id ON group_expenses (payer_id);

ALTER TABLE group_expenses ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE group_expenses FROM PUBLIC, anon, authenticated;

CREATE TABLE quiz_attempts (
	user_id VARCHAR(36) NOT NULL, 
	quiz_id VARCHAR(36) NOT NULL, 
	choice INTEGER NOT NULL, 
	correct BOOLEAN NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES profiles (id) ON DELETE CASCADE, 
	FOREIGN KEY(quiz_id) REFERENCES quizzes (id) ON DELETE CASCADE
);

CREATE INDEX ix_quiz_attempts_quiz_id ON quiz_attempts (quiz_id);

CREATE INDEX ix_quiz_attempts_user_id ON quiz_attempts (user_id);

ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE quiz_attempts FROM PUBLIC, anon, authenticated;

CREATE TABLE settlements (
	group_id VARCHAR(36) NOT NULL, 
	sender_id VARCHAR(36) NOT NULL, 
	recipient_id VARCHAR(36) NOT NULL, 
	amount_minor INTEGER NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(group_id) REFERENCES expense_groups (id) ON DELETE CASCADE, 
	FOREIGN KEY(sender_id) REFERENCES group_members (id) ON DELETE CASCADE, 
	FOREIGN KEY(recipient_id) REFERENCES group_members (id) ON DELETE CASCADE
);

CREATE INDEX ix_settlements_group_id ON settlements (group_id);

CREATE INDEX ix_settlements_recipient_id ON settlements (recipient_id);

CREATE INDEX ix_settlements_sender_id ON settlements (sender_id);

ALTER TABLE settlements ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE settlements FROM PUBLIC, anon, authenticated;

CREATE TABLE expense_splits (
	expense_id VARCHAR(36) NOT NULL, 
	member_id VARCHAR(36) NOT NULL, 
	amount_minor INTEGER NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (expense_id, member_id), 
	FOREIGN KEY(expense_id) REFERENCES group_expenses (id) ON DELETE CASCADE, 
	FOREIGN KEY(member_id) REFERENCES group_members (id) ON DELETE CASCADE
);

CREATE INDEX ix_expense_splits_expense_id ON expense_splits (expense_id);

CREATE INDEX ix_expense_splits_member_id ON expense_splits (member_id);

ALTER TABLE expense_splits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE expense_splits FROM PUBLIC, anon, authenticated;
