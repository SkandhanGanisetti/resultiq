-- 004: calculated results (total, percentage, grade, pass/fail) as database views.
-- Nothing is stored, so results always reflect the latest marks.

CREATE OR REPLACE VIEW student_exam_totals AS
SELECT
  m.student_id,
  es.exam_id,
  COUNT(*)                                                        AS subjects_count,
  SUM(COALESCE(m.marks_obtained, 0))                              AS total_marks,
  SUM(es.max_marks)                                               AS max_total,
  ROUND(SUM(COALESCE(m.marks_obtained, 0)) * 100.0
        / NULLIF(SUM(es.max_marks), 0), 2)                        AS percentage,
  COUNT(*) FILTER (WHERE m.is_absent OR m.marks_obtained < es.passing_marks) AS subjects_failed
FROM marks m
JOIN exam_subjects es ON es.id = m.exam_subject_id
GROUP BY m.student_id, es.exam_id;

CREATE OR REPLACE VIEW student_exam_results AS
SELECT
  t.student_id,
  t.exam_id,
  t.subjects_count,
  t.total_marks,
  t.max_total,
  t.percentage,
  g.grade,
  t.subjects_failed,
  CASE WHEN t.subjects_failed = 0 THEN 'Pass' ELSE 'Fail' END     AS result
FROM student_exam_totals t
LEFT JOIN LATERAL (
  SELECT grade
  FROM grade_scale gs
  WHERE t.percentage >= gs.min_percentage
  ORDER BY gs.min_percentage DESC
  LIMIT 1
) g ON TRUE;
