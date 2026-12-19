import mysql, { Pool, PoolConnection } from "mysql2/promise";
import { env } from "../config/env.js";

export interface QueryResult<T = unknown> {
  rows: T[];
  affectedRows: number;
  insertId?: number;
}

export interface IDatabaseClient {
  query<T = unknown>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<QueryResult>;
  transaction<T>(callback: (client: IDatabaseClient) => Promise<T>): Promise<T>;
  ping(): Promise<boolean>;
  close(): Promise<void>;
  isMock(): boolean;
}

// ---------------------------------------------------------------------------
// 1. In-Memory Mock Store for Automated Tests & Offline Development
// ---------------------------------------------------------------------------
class MockDatabaseClient implements IDatabaseClient {
  private users = new Map<string, Record<string, unknown>>();
  private profiles = new Map<string, Record<string, unknown>>();
  private sessions = new Map<string, Record<string, unknown>>();
  private mentorshipRequests = new Map<string, Record<string, unknown>>();
  private conversations = new Map<string, Record<string, unknown>>();
  private messages = new Map<string, Record<string, unknown>>();

  constructor() {
    this.seedSampleData();
  }

  private seedSampleData(): void {
    const studentUser = {
      id: "student-demo-alex",
      email: "student@alumnux.demo",
      password_hash: "$2b$10$2t5jJqWffkKw1FQpuXd0Bez6wzfAE4qOCjk6/VWGKKKznC6VglO9K",
      role: "STUDENT",
      status: "ACTIVE",
      is_verified: true,
      email_verified_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const studentProfile = {
      id: "prof-student-alex",
      user_id: "student-demo-alex",
      full_name: "Alex Rivera",
      headline: "Pre-final year CSE student passionate about cloud distributed systems",
      bio: "Pre-final year CSE student passionate about cloud distributed systems, Go, and high-performance backend engineering. Preparing for campus internships and product company off-campus drives.",
      department_code: "CSE",
      graduation_year: 2026,
      current_company: null,
      current_role: null,
      location_city: "Chennai",
      skills_json: JSON.stringify(["Go", "TypeScript", "React", "PostgreSQL", "Docker", "Algorithms & DS"]),
      avatar_url: null,
      linkedin_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const alumniUser = {
      id: "alumni-demo-jordan",
      email: "alumni@alumnux.demo",
      password_hash: "$2b$10$GX4IAaql6WSsQM7gWlxWg.1j.7mYs1UKXGKr.Df2dGf5ZMFyZx1sW",
      role: "ALUMNI",
      status: "ACTIVE",
      is_verified: true,
      email_verified_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const alumniProfile = {
      id: "prof-alumni-jordan",
      user_id: "alumni-demo-jordan",
      full_name: "Jordan Vance",
      headline: "Staff Platform Engineer at Stripe specializing in payment reliability",
      bio: "Staff Platform Engineer at Stripe specializing in payment reliability, global distributed architectures, and developer tooling. Offering mock interview guidance and resume critiques for aspiring engineers.",
      department_code: "IT",
      graduation_year: 2018,
      current_company: "Stripe",
      current_role: "Staff Platform Engineer",
      location_city: "Bengaluru",
      skills_json: JSON.stringify(["Distributed Systems", "Cloud Architecture (AWS/GCP)", "System Design", "Go", "Mentorship", "Referrals"]),
      avatar_url: null,
      linkedin_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    this.users.set(studentUser.id, studentUser);
    this.profiles.set(studentProfile.id, studentProfile);
    this.users.set(alumniUser.id, alumniUser);
    this.profiles.set(alumniProfile.id, alumniProfile);

    // Seed 1-on-1 Conversation
    const convAlexJordan = {
      id: "conv-alex-jordan",
      student_id: "student-demo-alex",
      alumni_id: "alumni-demo-jordan",
      mentorship_request_id: "mr-104",
      topic: "System Design & Distributed Queues",
      status: "active",
      last_message_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      last_message_preview: "Bring your repository link and architecture diagram to Saturday's call.",
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 80).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    };
    this.conversations.set(convAlexJordan.id, convAlexJordan);

    const msgs = [
      {
        id: "pm-aj-1",
        conversation_id: "conv-alex-jordan",
        sender_id: "alumni-demo-jordan",
        sender_name: "Jordan Vance",
        sender_role: "ALUMNI",
        content: "Hi Alex! Thanks for reaching out about distributed queues and Stripe's backend architecture. What specific areas would you like to review in our upcoming session?",
        status: "read",
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      },
      {
        id: "pm-aj-2",
        conversation_id: "conv-alex-jordan",
        sender_id: "student-demo-alex",
        sender_name: "Alex Rivera",
        sender_role: "STUDENT",
        content: "Hello Jordan! I've been implementing write-ahead logs and leader election in Go. I would love your advice on handling network partitions and idempotency keys.",
        status: "read",
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
        updated_at: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
      },
      {
        id: "pm-aj-3",
        conversation_id: "conv-alex-jordan",
        sender_id: "alumni-demo-jordan",
        sender_name: "Jordan Vance",
        sender_role: "ALUMNI",
        content: "Excellent project topic. Bring your repository link and architecture diagram to Saturday's call. We will walk through production failure modes together.",
        status: "read",
        created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
        updated_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      },
    ];

    for (const msg of msgs) {
      this.messages.set(msg.id, msg);
    }
  }

  isMock(): boolean {
    return true;
  }

  async ping(): Promise<boolean> {
    return true;
  }

  async close(): Promise<void> {
    this.users.clear();
    this.profiles.clear();
    this.sessions.clear();
    this.mentorshipRequests.clear();
    this.conversations.clear();
    this.messages.clear();
  }

  async transaction<T>(callback: (client: IDatabaseClient) => Promise<T>): Promise<T> {
    return callback(this);
  }

  async query<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
    const cleanSql = sql.replace(/[`'"]/g, "").replace(/\s+/g, " ").trim().toUpperCase();

    // Health / Ping
    if (cleanSql.startsWith("SELECT 1")) {
      return [{ "1": 1 }] as unknown as T[];
    }

    // SELECT user by email
    if (cleanSql.includes("FROM USERS") && cleanSql.includes("EMAIL = ?")) {
      const email = String(params[0]).toLowerCase();
      for (const user of this.users.values()) {
        if (String(user.email).toLowerCase() === email) {
          return [user as unknown as T];
        }
      }
      return [];
    }

    // SELECT user by id
    if (cleanSql.includes("FROM USERS") && cleanSql.includes("ID = ?")) {
      const id = String(params[0]);
      const user = this.users.get(id);
      return user ? [user as unknown as T] : [];
    }

    // SELECT profile by user_id
    if (cleanSql.includes("FROM PROFILES") && cleanSql.includes("USER_ID = ?")) {
      const userId = String(params[0]);
      for (const profile of this.profiles.values()) {
        if (profile.user_id === userId) {
          return [profile as unknown as T];
        }
      }
      return [];
    }

    // SELECT session by refresh_token_hash
    if (cleanSql.includes("FROM AUTH_SESSIONS") && cleanSql.includes("REFRESH_TOKEN_HASH = ?")) {
      const hash = String(params[0]);
      for (const session of this.sessions.values()) {
        if (session.refresh_token_hash === hash) {
          return [session as unknown as T];
        }
      }
      return [];
    }

    // SELECT directory users with pagination & search
    if (cleanSql.includes("FROM USERS U JOIN PROFILES P")) {
      const results: Record<string, unknown>[] = [];
      for (const user of this.users.values()) {
        if (user.status !== "ACTIVE" && user.status !== "PENDING_VERIFICATION") continue;
        const profile = Array.from(this.profiles.values()).find((p) => p.user_id === user.id);
        if (!profile) continue;

        results.push({
          id: user.id,
          email: user.email,
          role: user.role,
          status: user.status,
          is_verified: user.is_verified,
          full_name: profile.full_name,
          headline: profile.headline,
          bio: profile.bio,
          department_code: profile.department_code,
          graduation_year: profile.graduation_year,
          current_company: profile.current_company,
          current_role: profile.current_role,
          location_city: profile.location_city,
          skills_json: profile.skills_json,
          avatar_url: profile.avatar_url,
          linkedin_url: profile.linkedin_url,
        });
      }
      return results as unknown as T[];
    }

    // SELECT mentorship requests for user
    if (cleanSql.includes("FROM MENTORSHIP_REQUESTS") && (cleanSql.includes("REQUESTER_ID = ?") || cleanSql.includes("RECIPIENT_ID = ?"))) {
      const userId = String(params[0]);
      const reqs: Record<string, unknown>[] = [];
      for (const r of this.mentorshipRequests.values()) {
        if (r.requester_id === userId || r.recipient_id === userId) {
          reqs.push(r);
        }
      }
      return reqs as unknown as T[];
    }

    // SELECT single mentorship request by id
    if (cleanSql.includes("FROM MENTORSHIP_REQUESTS") && cleanSql.includes("ID = ?")) {
      const id = String(params[0]);
      const req = this.mentorshipRequests.get(id);
      return req ? [req as unknown as T] : [];
    }

    // SELECT conversations for user
    if (cleanSql.includes("FROM CONVERSATIONS")) {
      if (cleanSql.includes("STUDENT_ID = ? AND ALUMNI_ID = ?")) {
        const sId = String(params[0]);
        const aId = String(params[1]);
        for (const c of this.conversations.values()) {
          if (
            (c.student_id === sId && c.alumni_id === aId) ||
            (c.student_id === aId && c.alumni_id === sId)
          ) {
            return [c as unknown as T];
          }
        }
        return [];
      }

      if (cleanSql.includes("STUDENT_ID = ? OR ALUMNI_ID = ?") || cleanSql.includes("STUDENT_ID = ?") || cleanSql.includes("ALUMNI_ID = ?")) {
        const userId = String(params[0]);
        const results: Record<string, unknown>[] = [];
        for (const c of this.conversations.values()) {
          if (c.student_id === userId || c.alumni_id === userId) {
            results.push(c);
          }
        }
        return results as unknown as T[];
      }

      if (cleanSql.includes("WHERE ID = ?")) {
        const id = String(params[0]);
        const conv = this.conversations.get(id);
        return conv ? [conv as unknown as T] : [];
      }
    }

    // SELECT messages for conversation
    if (cleanSql.includes("FROM MESSAGES") && cleanSql.includes("CONVERSATION_ID = ?")) {
      const convId = String(params[0]);
      const msgs: Record<string, unknown>[] = [];
      for (const m of this.messages.values()) {
        if (m.conversation_id === convId) {
          msgs.push(m);
        }
      }
      msgs.sort((a, b) => new Date(String(a.created_at)).getTime() - new Date(String(b.created_at)).getTime());
      return msgs as unknown as T[];
    }

    return [];
  }

  async execute(sql: string, params: unknown[] = []): Promise<QueryResult> {
    const cleanSql = sql.replace(/[`'"]/g, "").replace(/\s+/g, " ").trim().toUpperCase();

    // INSERT INTO users
    if (cleanSql.startsWith("INSERT INTO USERS")) {
      const [id, email, passwordHash, role, status, isVerified] = params as [
        string,
        string,
        string,
        string,
        string,
        boolean
      ];

      // Check unique email
      for (const u of this.users.values()) {
        if (String(u.email).toLowerCase() === email.toLowerCase()) {
          const err = new Error("Duplicate entry for key 'email'");
          (err as unknown as { code: string }).code = "ER_DUP_ENTRY";
          throw err;
        }
      }

      this.users.set(id, {
        id,
        email: email.toLowerCase(),
        password_hash: passwordHash,
        role,
        status: status || "ACTIVE",
        is_verified: isVerified ?? false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return { rows: [], affectedRows: 1 };
    }

    // INSERT INTO profiles
    if (cleanSql.startsWith("INSERT INTO PROFILES")) {
      const [
        id,
        userId,
        fullName,
        headline,
        bio,
        departmentCode,
        graduationYear,
        rollNumber,
        currentCompany,
        currentRole,
        experienceYears,
        locationCity,
        locationCountry,
        linkedinUrl,
        githubUrl,
        portfolioUrl,
        skillsJson,
      ] = params as [
        string,
        string,
        string,
        string | null,
        string | null,
        string,
        number,
        string | null,
        string | null,
        string | null,
        number,
        string | null,
        string | null,
        string | null,
        string | null,
        string | null,
        string | null
      ];

      this.profiles.set(id, {
        id,
        user_id: userId,
        full_name: fullName,
        headline,
        bio,
        department_code: departmentCode,
        graduation_year: graduationYear,
        roll_number: rollNumber,
        current_company: currentCompany,
        current_role: currentRole,
        experience_years: experienceYears || 0,
        location_city: locationCity,
        location_country: locationCountry,
        linkedin_url: linkedinUrl,
        github_url: githubUrl,
        portfolio_url: portfolioUrl,
        skills_json: skillsJson,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return { rows: [], affectedRows: 1 };
    }

    // UPDATE profiles
    if (cleanSql.startsWith("UPDATE PROFILES")) {
      const userId = String(params[params.length - 1]);
      for (const [id, prof] of this.profiles.entries()) {
        if (prof.user_id === userId) {
          const updated: Record<string, any> = { ...prof, updated_at: new Date().toISOString() };
          const setMatch = cleanSql.match(/SET (.+) WHERE USER_ID/i);
          if (setMatch) {
            const clauses = setMatch[1].split(",");
            let pIdx = 0;
            for (const clause of clauses) {
              const col = clause.split("=")[0].trim().toLowerCase();
              if (col !== "updated_at") {
                updated[col] = params[pIdx++];
              }
            }
          }
          this.profiles.set(id, updated as any);
          return { rows: [], affectedRows: 1 };
        }
      }
      return { rows: [], affectedRows: 0 };
    }

    // INSERT INTO auth_sessions
    if (cleanSql.startsWith("INSERT INTO AUTH_SESSIONS")) {
      const [id, userId, refreshTokenHash, expiresAt] = params as [
        string,
        string,
        string,
        string | Date
      ];

      this.sessions.set(id, {
        id,
        user_id: userId,
        refresh_token_hash: refreshTokenHash,
        expires_at: expiresAt instanceof Date ? expiresAt.toISOString() : expiresAt,
        revoked_at: null,
        replaced_by_session_id: null,
        created_at: new Date().toISOString(),
        last_used_at: new Date().toISOString(),
      });
      return { rows: [], affectedRows: 1 };
    }

    // UPDATE auth_sessions
    if (cleanSql.startsWith("UPDATE AUTH_SESSIONS")) {
      if (cleanSql.includes("WHERE USER_ID = ?")) {
        const userId = String(params[params.length - 1]);
        let count = 0;
        for (const [id, sess] of this.sessions.entries()) {
          if (sess.user_id === userId && !sess.revoked_at) {
            this.sessions.set(id, {
              ...sess,
              revoked_at: new Date().toISOString(),
            });
            count++;
          }
        }
        return { rows: [], affectedRows: count };
      }

      if (cleanSql.includes("WHERE ID = ?")) {
        const id = String(params[params.length - 1]);
        const sess = this.sessions.get(id);
        if (sess && (!cleanSql.includes("AND REVOKED_AT IS NULL") || !sess.revoked_at)) {
          this.sessions.set(id, {
            ...sess,
            revoked_at: new Date().toISOString(),
            replaced_by_session_id: params[0] ? String(params[0]) : null,
          });
          return { rows: [], affectedRows: 1 };
        }
        return { rows: [], affectedRows: 0 };
      }
    }

    // INSERT INTO mentorship_requests
    if (cleanSql.startsWith("INSERT INTO MENTORSHIP_REQUESTS")) {
      const [id, requesterId, recipientId, topicId, message, status] = params as [
        string,
        string,
        string,
        string | null,
        string,
        string
      ];

      this.mentorshipRequests.set(id, {
        id,
        requester_id: requesterId,
        recipient_id: recipientId,
        topic_id: topicId,
        message,
        status: status || "PENDING",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return { rows: [], affectedRows: 1 };
    }

    // UPDATE mentorship_requests SET status
    if (cleanSql.startsWith("UPDATE MENTORSHIP_REQUESTS SET STATUS")) {
      const status = String(params[0]);
      const id = String(params[1]);
      const req = this.mentorshipRequests.get(id);
      if (req && (!cleanSql.includes("AND STATUS = PENDING") || String(req.status).toUpperCase() === "PENDING")) {
        this.mentorshipRequests.set(id, {
          ...req,
          status,
          updated_at: new Date().toISOString(),
        });
        return { rows: [], affectedRows: 1 };
      }
    }

    // INSERT INTO conversations
    if (cleanSql.startsWith("INSERT INTO CONVERSATIONS")) {
      const [id, studentId, alumniId, mentorshipRequestId, topic, status] = params as [
        string,
        string,
        string,
        string | null,
        string | null,
        string
      ];

      this.conversations.set(id, {
        id,
        student_id: studentId,
        alumni_id: alumniId,
        mentorship_request_id: mentorshipRequestId,
        topic: topic || "Direct Mentorship Conversation",
        status: status || "active",
        last_message_at: new Date().toISOString(),
        last_message_preview: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return { rows: [], affectedRows: 1 };
    }

    // UPDATE conversations (last message)
    if (cleanSql.startsWith("UPDATE CONVERSATIONS")) {
      const preview = String(params[0]);
      const id = String(params[1]);
      const conv = this.conversations.get(id);
      if (conv) {
        this.conversations.set(id, {
          ...conv,
          last_message_preview: preview,
          last_message_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        return { rows: [], affectedRows: 1 };
      }
    }

    // INSERT INTO messages
    if (cleanSql.startsWith("INSERT INTO MESSAGES")) {
      const [id, conversationId, senderId, senderName, senderRole, content, status] = params as [
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ];

      this.messages.set(id, {
        id,
        conversation_id: conversationId,
        sender_id: senderId,
        sender_name: senderName,
        sender_role: senderRole,
        content,
        status: status || "sent",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return { rows: [], affectedRows: 1 };
    }

    // UPDATE messages SET status = 'read'
    if (cleanSql.startsWith("UPDATE MESSAGES SET STATUS = READ")) {
      const convId = String(params[0]);
      const otherUserId = String(params[1]);
      let count = 0;
      for (const [id, m] of this.messages.entries()) {
        if (m.conversation_id === convId && m.sender_id !== otherUserId && m.status !== "read") {
          this.messages.set(id, { ...m, status: "read", updated_at: new Date().toISOString() });
          count++;
        }
      }
      return { rows: [], affectedRows: count };
    }

    return { rows: [], affectedRows: 0 };
  }
}

// ---------------------------------------------------------------------------
// 2. Real MySQL Pool Client (cPanel / Local MySQL)
// ---------------------------------------------------------------------------
class MySQLDatabaseClient implements IDatabaseClient {
  private pool: Pool;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  isMock(): boolean {
    return false;
  }

  async ping(): Promise<boolean> {
    try {
      const connection = await this.pool.getConnection();
      await connection.ping();
      connection.release();
      return true;
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  async query<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
    const [rows] = await this.pool.query(sql, params as any);
    return rows as T[];
  }

  async execute(sql: string, params: unknown[] = []): Promise<QueryResult> {
    const [result] = await this.pool.execute(sql, params as any);
    const res = result as { affectedRows?: number; insertId?: number };
    return {
      rows: [],
      affectedRows: res.affectedRows ?? 0,
      insertId: res.insertId,
    };
  }

  async transaction<T>(callback: (client: IDatabaseClient) => Promise<T>): Promise<T> {
    const connection: PoolConnection = await this.pool.getConnection();
    await connection.beginTransaction();

    const trxClient: IDatabaseClient = {
      isMock: () => false,
      ping: async () => true,
      close: async () => {},
      query: async <K = unknown>(sql: string, params: unknown[] = []): Promise<K[]> => {
        const [rows] = await connection.query(sql, params as any);
        return rows as K[];
      },
      execute: async (sql: string, params: unknown[] = []): Promise<QueryResult> => {
        const [result] = await connection.execute(sql, params as any);
        const res = result as { affectedRows?: number; insertId?: number };
        return {
          rows: [],
          affectedRows: res.affectedRows ?? 0,
          insertId: res.insertId,
        };
      },
      transaction: async <K>(subCb: (c: IDatabaseClient) => Promise<K>): Promise<K> => {
        return subCb(trxClient);
      },
    };

    try {
      const result = await callback(trxClient);
      await connection.commit();
      return result;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }
}

// ---------------------------------------------------------------------------
// 3. Factory & Global Instance
// ---------------------------------------------------------------------------
let dbInstance: IDatabaseClient | null = null;

export function getDatabaseClient(): IDatabaseClient {
  if (dbInstance) {
    return dbInstance;
  }

  // In test environment or when configured for mock testing
  if (env.NODE_ENV === "test") {
    dbInstance = new MockDatabaseClient();
    return dbInstance;
  }

  try {
    const pool = mysql.createPool({
      host: env.DATABASE_HOST,
      port: env.DATABASE_PORT,
      user: env.DATABASE_USER!,
      password: env.DATABASE_PASSWORD ?? "",
      database: env.DATABASE_NAME,
      waitForConnections: true,
      connectionLimit: env.DATABASE_CONNECTION_LIMIT,
      connectTimeout: env.DATABASE_CONNECT_TIMEOUT_MS,
      charset: "utf8mb4_unicode_ci",
    });

    dbInstance = new MySQLDatabaseClient(pool);
    return dbInstance;
  } catch (error) {
    // Fail fast outside test mode instead of silently serving an in-memory mock.
    const message = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`MySQL pool initialization failed: ${message}`);
  }
}

export function setDatabaseClient(client: IDatabaseClient): void {
  dbInstance = client;
}
