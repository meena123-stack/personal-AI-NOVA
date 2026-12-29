import { Router } from 'express';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const router = Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');

const SEED_PROJECTS = [
  {
    id: 'proj-nova-core',
    title: 'NOVA AI Assistant',
    description: 'Full-stack personal AI assistant with real LLM integration, Web Speech voice interaction, study notes, and defensive cybersecurity guidance.',
    category: 'AI & Web App',
    status: 'In Progress',
    progress: 85,
    tags: ['HTML5', 'CSS3', 'JavaScript', 'Node.js', 'Express'],
    updatedAt: '2026-12-28T08:00:00.000Z',
  },
  {
    id: 'proj-cyber-checklist',
    title: 'Campus Cyber Hygiene Guide',
    description: 'Interactive student awareness guide covering phishing detection, password managers, MFA setup, and safe public Wi-Fi habits.',
    category: 'Cyber Security',
    status: 'Completed',
    progress: 100,
    tags: ['Security', 'MFA', 'Documentation'],
    updatedAt: '2026-12-22T10:30:00.000Z',
  },
  {
    id: 'proj-dsa-notes',
    title: 'DSA Final-Year Revision Pack',
    description: 'Structured study notes and Python/Java code templates for trees, graphs, dynamic programming, and time-complexity analysis.',
    category: 'Study Notes',
    status: 'Planning',
    progress: 40,
    tags: ['Python', 'Java', 'Algorithms'],
    updatedAt: '2026-12-18T14:15:00.000Z',
  },
];

async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(PROJECTS_FILE);
  } catch {
    await fs.writeFile(PROJECTS_FILE, JSON.stringify(SEED_PROJECTS, null, 2), 'utf8');
  }
}

async function readProjects() {
  await ensureStore();
  const raw = await fs.readFile(PROJECTS_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

async function writeProjects(list) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${PROJECTS_FILE}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(list, null, 2), 'utf8');
  await fs.rename(tempPath, PROJECTS_FILE);
}

function sanitizeProjectInput(body = {}) {
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 80) : '';
  const description =
    typeof body.description === 'string' ? body.description.trim().slice(0, 500) : '';
  const category =
    typeof body.category === 'string' ? body.category.trim().slice(0, 40) : 'General';
  const allowedStatuses = ['Planning', 'In Progress', 'Completed'];
  const status = allowedStatuses.includes(body.status) ? body.status : 'Planning';
  const rawProgress = Number(body.progress);
  const progress = Number.isFinite(rawProgress)
    ? Math.max(0, Math.min(100, Math.round(rawProgress)))
    : status === 'Completed'
      ? 100
      : 0;
  const tags = Array.isArray(body.tags)
    ? body.tags
        .map((t) => String(t).trim().slice(0, 24))
        .filter(Boolean)
        .slice(0, 6)
    : typeof body.tags === 'string'
      ? body.tags
          .split(',')
          .map((t) => t.trim().slice(0, 24))
          .filter(Boolean)
          .slice(0, 6)
      : [];

  return { title, description, category, status, progress, tags };
}

router.get('/', async (_req, res, next) => {
  try {
    const projects = await readProjects();
    res.json({ ok: true, projects });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = sanitizeProjectInput(req.body);
    if (!data.title) {
      return res.status(400).json({ ok: false, error: 'Project title is required.' });
    }
    const projects = await readProjects();
    const project = {
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      ...data,
      updatedAt: new Date().toISOString(),
    };
    projects.unshift(project);
    await writeProjects(projects);
    res.status(201).json({ ok: true, project });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const projects = await readProjects();
    const idx = projects.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ ok: false, error: 'Project not found.' });
    }
    const patch = sanitizeProjectInput({ ...projects[idx], ...req.body });
    if (!patch.title) {
      return res.status(400).json({ ok: false, error: 'Project title cannot be empty.' });
    }
    projects[idx] = {
      ...projects[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await writeProjects(projects);
    res.json({ ok: true, project: projects[idx] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const projects = await readProjects();
    const nextList = projects.filter((p) => p.id !== req.params.id);
    if (nextList.length === projects.length) {
      return res.status(404).json({ ok: false, error: 'Project not found.' });
    }
    await writeProjects(nextList);
    res.json({ ok: true, deletedId: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
