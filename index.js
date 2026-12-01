const express = require('express');
const pool = require('./db');
const app = express();

const port = 3000;

const cors = require('cors');

app.use(cors());
app.use(express.json());

const studentFields = ['name', 'email', 'studentId', 'course', 'mealPlan'];
const dbFields = {
    name: 'name',
    email: 'email',
    studentId: 'student_id',
    course: 'course',
    mealPlan: 'meal_plan'
};



app.post('/api/students', async (req, res) => {
    const { name, email, studentId, course, mealPlan } = req.body;
    if (!name || !email || !studentId || !course || !mealPlan) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
        const result = await pool.query(
            `INSERT INTO students (name, email, student_id, course, meal_plan)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [name, email, studentId, course, mealPlan]
        );
        return res.status(201).json({
            message: 'Student registered successfully',
            student: result.rows[0]
        });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(401).json({ error: 'Student already exists' });
        }

        console.error('Failed to create student:', error.message);
        return res.status(500).json({ error: 'Failed to create student' });
    }
});

app.get('/api/students', async (_req, res) => {
    try {
        const result = await pool.query('SELECT * FROM students ORDER BY id ASC');
        return res.json(result.rows);
    } catch (error) {
        console.error('Failed to read students:', error.message);
        return res.status(500).json({ error: 'Failed to read students' });
    }
});

app.get('/api/students/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(404).json({ error: 'Invalid student id' });
    }

    try {
        const result = await pool.query('SELECT * FROM students WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }
        return res.json(result.rows[0]);
    } catch (error) {
        console.error('Failed to read student:', error.message);
        return res.status(500).json({ error: 'Failed to read student' });
    }
});

app.put('/api/students/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid student id' });
    }

    const updates = studentFields.filter((field) => req.body[field] !== undefined);
    if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
    }

    const setClause = updates.map((field, index) => `${dbFields[field]} = $${index + 1}`).join(', ');
    const values = updates.map((field) => req.body[field]);
    values.push(id);

    try {
        const result = await pool.query(
            `UPDATE students SET ${setClause} WHERE id = $${values.length} RETURNING *`,
            values
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }
        return res.json({ message: 'Student updated successfully', student: result.rows[0] });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Student already exists' });
        }
        console.error('Failed to update student:', error.message);
        return res.status(500).json({ error: 'Failed to update student' });
    }
});

app.delete('/api/students/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid student id' });
    }

    try {
        const result = await pool.query('DELETE FROM students WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Student not found' });
        }
        return res.json({ message: 'Student deleted successfully', student: result.rows[0] });
    } catch (error) {
        console.error('Failed to delete student:', error.message);
        return res.status(500).json({ error: 'Failed to delete student' });
    }
});

if (require.main === module) {
    app.listen(port, () => {
        console.log(`Server is running on http://localhost:${port}`);
    });
}

module.exports = app;


