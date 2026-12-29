/**
 * NOVA AI — Projects Tracker View (Backend JSON-persisted CRUD)
 */

import { fetchProjects, createProject, updateProject, deleteProject } from '../api.js';
import { state } from '../state.js';
import { escapeHtml } from '../markdown.js';

export function renderProjectsView(container, ctx) {
  let filter = 'All';
  let editingId = null;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>My Projects</h1>
        <p>Track your college projects, study packs, and ideas — saved directly on the NOVA AI backend.</p>
      </div>
      <button type="button" class="btn btn-primary" id="newProjectBtn">+ New Project</button>
    </div>

    <div class="tab-pills" id="projectFilters" style="margin-bottom:18px">
      ${['All', 'In Progress', 'Completed', 'Planning']
        .map((s) => `<button type="button" class="tab-pill ${s === filter ? 'is-active' : ''}" data-filter="${s}">${s}</button>`)
        .join('')}
    </div>

    <div class="projects-grid" id="projectsGrid">
      <div class="card" style="color:var(--text-secondary)">Loading projects...</div>
    </div>

    <!-- Create / Edit Modal -->
    <div class="modal-overlay" id="projectModal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <div class="modal-box">
        <div class="card-title-row">
          <h2 class="card-title" id="modalTitle">New Project</h2>
          <button type="button" class="btn btn-ghost btn-sm" id="closeModalBtn">Close</button>
        </div>
        <form class="modal-form" id="projectForm">
          <div>
            <label class="field-label" for="projTitle">Title</label>
            <input type="text" class="input" id="projTitle" maxlength="80" required placeholder="e.g., Smart Attendance System" />
          </div>
          <div>
            <label class="field-label" for="projDesc">Description</label>
            <textarea class="textarea" id="projDesc" maxlength="500" style="min-height:76px" placeholder="Short summary of goals or tech stack..."></textarea>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div>
              <label class="field-label" for="projCategory">Category</label>
              <input type="text" class="input" id="projCategory" placeholder="AI & Web App" />
            </div>
            <div>
              <label class="field-label" for="projStatus">Status</label>
              <select class="select" id="projStatus">
                <option value="Planning">Planning</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div>
              <label class="field-label" for="projProgress">Progress (%)</label>
              <input type="number" class="input" id="projProgress" min="0" max="100" value="25" />
            </div>
            <div>
              <label class="field-label" for="projTags">Tags (comma separated)</label>
              <input type="text" class="input" id="projTags" placeholder="Python, HTML, AI" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
            <button type="button" class="btn btn-ghost" id="cancelModalBtn">Cancel</button>
            <button type="submit" class="btn btn-primary" id="saveProjectBtn">Save Project</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const grid = container.querySelector('#projectsGrid');
  const modal = container.querySelector('#projectModal');
  const modalTitle = container.querySelector('#modalTitle');
  const form = container.querySelector('#projectForm');
  const titleEl = container.querySelector('#projTitle');
  const descEl = container.querySelector('#projDesc');
  const catEl = container.querySelector('#projCategory');
  const statusEl = container.querySelector('#projStatus');
  const progEl = container.querySelector('#projProgress');
  const tagsEl = container.querySelector('#projTags');

  const closeModal = () => {
    modal.classList.remove('is-open');
    editingId = null;
    form.reset();
  };

  const openModal = (project = null) => {
    editingId = project ? project.id : null;
    modalTitle.textContent = project ? 'Edit Project' : 'New Project';
    titleEl.value = project?.title || '';
    descEl.value = project?.description || '';
    catEl.value = project?.category || 'Web App';
    statusEl.value = project?.status || 'Planning';
    progEl.value = project?.progress ?? 20;
    tagsEl.value = Array.isArray(project?.tags) ? project.tags.join(', ') : '';
    modal.classList.add('is-open');
    titleEl.focus();
  };

  const renderGrid = () => {
    const items =
      filter === 'All'
        ? state.projects
        : state.projects.filter((p) => p.status === filter);

    if (!items.length) {
      grid.innerHTML = `<div class="card" style="color:var(--text-secondary)">No projects in "${escapeHtml(filter)}". Click <strong>+ New Project</strong> to add one.</div>`;
      return;
    }

    grid.innerHTML = items
      .map((p) => {
        const badgeCls =
          p.status === 'Completed'
            ? 'project-badge is-completed'
            : p.status === 'Planning'
              ? 'project-badge is-planning'
              : 'project-badge';
        return `
          <article class="card project-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <span class="${badgeCls}">${escapeHtml(p.status)}</span>
              <span style="font-size:0.74rem;color:var(--text-muted)">${escapeHtml(p.category || 'General')}</span>
            </div>
            <div>
              <h3 style="margin:0 0 6px;font-size:1.05rem">${escapeHtml(p.title)}</h3>
              <p style="margin:0;font-size:0.84rem;color:var(--text-secondary)">${escapeHtml(p.description || 'No description provided.')}</p>
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text-muted);margin-bottom:5px">
                <span>Progress</span><span>${p.progress ?? 0}%</span>
              </div>
              <div class="progress-bar-track">
                <div class="progress-bar-fill" style="width:${p.progress ?? 0}%"></div>
              </div>
            </div>
            <div class="tag-list">
              ${(p.tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
            </div>
            <div style="display:flex;gap:8px;margin-top:auto;padding-top:6px">
              <button type="button" class="btn btn-secondary btn-sm" data-ask-id="${escapeHtml(p.id)}">Ask NOVA</button>
              <button type="button" class="btn btn-ghost btn-sm" data-edit-id="${escapeHtml(p.id)}">Edit</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-id="${escapeHtml(p.id)}" style="margin-left:auto">Delete</button>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const proj = state.projects.find((p) => p.id === btn.dataset.editId);
        if (proj) openModal(proj);
      });
    });

    grid.querySelectorAll('[data-ask-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const proj = state.projects.find((p) => p.id === btn.dataset.askId);
        if (!proj) return;
        state.pendingPrompt = `Help me plan the next practical steps and viva presentation points for my project "${proj.title}": ${proj.description}`;
        ctx.navigate('chat');
      });
    });

    grid.querySelectorAll('[data-del-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await deleteProject(btn.dataset.delId);
          state.projects = state.projects.filter((p) => p.id !== btn.dataset.delId);
          renderGrid();
          ctx.toast('Project deleted.', 'success');
        } catch (err) {
          ctx.toast(err.message, 'error');
        }
      });
    });
  };

  const load = async () => {
    try {
      const data = await fetchProjects();
      state.projects = data.projects || [];
      renderGrid();
    } catch (err) {
      grid.innerHTML = `<div class="alert is-err">Failed to load projects: ${escapeHtml(err.message)}</div>`;
    }
  };

  container.querySelector('#newProjectBtn').addEventListener('click', () => openModal());
  container.querySelector('#closeModalBtn').addEventListener('click', closeModal);
  container.querySelector('#cancelModalBtn').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  container.querySelectorAll('#projectFilters .tab-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      container.querySelectorAll('#projectFilters .tab-pill').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderGrid();
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      title: titleEl.value.trim(),
      description: descEl.value.trim(),
      category: catEl.value.trim() || 'General',
      status: statusEl.value,
      progress: Number(progEl.value),
      tags: tagsEl.value,
    };
    try {
      if (editingId) {
        const res = await updateProject(editingId, payload);
        state.projects = state.projects.map((p) => (p.id === editingId ? res.project : p));
        ctx.toast('Project updated.', 'success');
      } else {
        const res = await createProject(payload);
        state.projects.unshift(res.project);
        ctx.toast('Project created!', 'success');
      }
      closeModal();
      renderGrid();
    } catch (err) {
      ctx.toast(err.message, 'error');
    }
  });

  load();
}
