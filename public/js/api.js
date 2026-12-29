/**
 * NOVA AI — Backend API Client
 */

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Server returned an unexpected response (HTTP ${response.status}).`);
  }

  if (!response.ok || data.ok === false) {
    const err = new Error(data?.error || `Request failed with HTTP ${response.status}.`);
    err.status = response.status;
    err.code = data?.code || 'HTTP_ERROR';
    throw err;
  }

  return data;
}

export async function fetchHealth() {
  return requestJson('/api/health');
}

export async function sendChatMessage({
  message,
  history = [],
  mode = 'general',
  codeLanguage = '',
  studyAction = '',
  cyberTopic = '',
  customInstruction = '',
}) {
  return requestJson('/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      message,
      history,
      mode,
      codeLanguage,
      studyAction,
      cyberTopic,
      customInstruction,
    }),
  });
}

export async function fetchProjects() {
  return requestJson('/api/projects');
}

export async function createProject(project) {
  return requestJson('/api/projects', {
    method: 'POST',
    body: JSON.stringify(project),
  });
}

export async function updateProject(id, patch) {
  return requestJson(`/api/projects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export async function deleteProject(id) {
  return requestJson(`/api/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
