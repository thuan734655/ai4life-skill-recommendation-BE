import { db } from "../config/database";

async function updatePopularity() {
  await db.query("TRUNCATE skill_popularity_by_category");

  await db.query(`
    INSERT INTO skill_popularity_by_category (category, skill, jd_count, total_jd_in_category, popularity_percent)
    SELECT
      jd.category,
      js.skill,
      COUNT(*) AS jd_count,
      total.total_jd,
      ROUND(COUNT(*) * 100.0 / total.total_jd, 2) AS popularity_percent
    FROM jd_skills js
    JOIN job_descriptions jd ON js.jd_id = jd.id
    JOIN (
      SELECT category, COUNT(*) AS total_jd
      FROM job_descriptions
      GROUP BY category
    ) total ON jd.category = total.category
    GROUP BY jd.category, js.skill, total.total_jd
  `);

  console.log("✅ Đã cập nhật skill_popularity_by_category");
}

updatePopularity().then(() => process.exit(0));
