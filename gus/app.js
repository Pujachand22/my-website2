const searchForm = document.querySelector("#search-form");
const usernameInput = document.querySelector("#username-input");
const searchButton = document.querySelector("#search-button");
const searchMessage = document.querySelector("#search-message");
const results = document.querySelector("#results");
const statusPanel = document.querySelector("#status-panel");
const profileCard = document.querySelector("#profile-card");
const repositoriesSection = document.querySelector("#repositories-section");
const repoCount = document.querySelector("#repo-count");
const repoList = document.querySelector("#repo-list");

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchUser();
});

async function searchUser() {
  const username = usernameInput.value.trim();
  if (!username) {
    searchMessage.textContent = "Enter a GitHub username to get started.";
    usernameInput.focus();
    return;
  }

  searchMessage.textContent = "";
  clearResults();
  setLoading(true);
  showStatus("Searching GitHub...", "loading");

  try {
    const profileResponse = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}`
    );

    if (!profileResponse.ok) {
      throw new Error(getApiErrorMessage(profileResponse.status, "profile"));
    }

    const profile = await profileResponse.json();
    renderProfile(profile);

    try {
      const reposResponse = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=10`
      );

      if (!reposResponse.ok) {
        throw new Error(getApiErrorMessage(reposResponse.status, "repositories"));
      }

      renderRepositories(await reposResponse.json());
      hideStatus();
    } catch (error) {
      showStatus(
        error instanceof TypeError
          ? "We couldn’t load repositories. Check your connection and try again."
          : error.message,
        "error"
      );
    }
  } catch (error) {
    showStatus(
      error instanceof TypeError
        ? "Unable to connect to GitHub. Check your internet connection and try again."
        : error.message,
      "error"
    );
  } finally {
    setLoading(false);
  }
}

function getApiErrorMessage(status, resource) {
  if (status === 404 && resource === "profile") {
    return "No GitHub user was found with that username. Check the spelling and try again.";
  }
  if (status === 403 || status === 429) {
    return "GitHub is rate-limiting requests right now. Please wait a little and try again.";
  }
  if (resource === "repositories") {
    return "Your profile was found, but GitHub couldn’t load its repositories. Please try again later.";
  }
  return "GitHub couldn’t load this profile. Please try again in a moment.";
}

function setLoading(isLoading) {
  searchButton.disabled = isLoading;
  results.setAttribute("aria-busy", String(isLoading));
  searchButton.querySelector("span").textContent = isLoading ? "Searching" : "Search";
}

function clearResults() {
  profileCard.replaceChildren();
  repoList.replaceChildren();
  profileCard.hidden = true;
  repositoriesSection.hidden = true;
  repoCount.textContent = "";
  hideStatus();
}

function showStatus(message, state) {
  statusPanel.replaceChildren();
  statusPanel.dataset.state = state;

  if (state === "loading") {
    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.setAttribute("aria-hidden", "true");
    statusPanel.append(spinner);
  }

  const text = document.createElement("span");
  text.textContent = message;
  statusPanel.append(text);
  statusPanel.hidden = false;
}

function hideStatus() {
  statusPanel.hidden = true;
  statusPanel.replaceChildren();
  delete statusPanel.dataset.state;
}

function createExternalLink(url, label, className) {
  const link = document.createElement("a");
  link.className = className;
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = label;
  return link;
}

function renderProfile(profile) {
  const avatar = document.createElement("img");
  avatar.className = "avatar";
  avatar.src = profile.avatar_url;
  avatar.alt = `Avatar for ${profile.login}`;

  const identity = document.createElement("div");
  identity.className = "profile-identity";

  const name = document.createElement("h2");
  name.className = "profile-name";
  name.textContent = profile.name || profile.login || "No name provided";

  const login = document.createElement("p");
  login.className = "profile-login";
  login.textContent = `@${profile.login}`;

  const profileLink = createExternalLink(profile.html_url, "View GitHub profile", "profile-link");
  profileLink.append(createExternalIcon());
  identity.append(name, login, profileLink);

  const stats = document.createElement("div");
  stats.className = "profile-stats";
  stats.append(
    createStat("Repositories", profile.public_repos),
    createStat("Followers", profile.followers),
    createStat("Following", profile.following)
  );

  profileCard.append(avatar, identity, stats);
  profileCard.hidden = false;
}

function createStat(label, value) {
  const stat = document.createElement("div");
  stat.className = "stat";

  const statValue = document.createElement("span");
  statValue.className = "stat-value";
  statValue.textContent = Number(value).toLocaleString();

  const statLabel = document.createElement("span");
  statLabel.className = "stat-label";
  statLabel.textContent = label;

  stat.append(statValue, statLabel);
  return stat;
}

function renderRepositories(repositories) {
  repositoriesSection.hidden = false;

  if (repositories.length === 0) {
    repoCount.textContent = "0 repositories";
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "status-panel";
    emptyMessage.textContent = "No public repositories yet. Check back later!";
    repoList.append(emptyMessage);
    return;
  }

  repoCount.textContent = `${repositories.length} ${repositories.length === 1 ? "repository" : "repositories"}`;
  repositories.forEach((repository) => {
    repoList.append(createRepositoryCard(repository));
  });
}

function createRepositoryCard(repository) {
  const card = document.createElement("article");
  card.className = "repo-card";

  const name = createExternalLink(repository.html_url, repository.name, "repo-name");
  const description = document.createElement("p");
  description.className = "repo-description";
  description.textContent = repository.description || "No description provided.";
  if (!repository.description) {
    description.classList.add("is-empty");
  }

  const metadata = document.createElement("div");
  metadata.className = "repo-meta";

  if (repository.language) {
    const language = document.createElement("span");
    language.className = "repo-language";
    const dot = document.createElement("span");
    dot.className = "language-dot";
    dot.setAttribute("aria-hidden", "true");
    const languageName = document.createElement("span");
    languageName.textContent = repository.language;
    language.append(dot, languageName);
    metadata.append(language);
  }

  const stars = document.createElement("span");
  stars.className = "repo-stars";
  stars.append(createStarIcon());
  const starCount = document.createElement("span");
  starCount.textContent = Number(repository.stargazers_count).toLocaleString();
  stars.append(starCount);
  metadata.append(stars);

  card.append(name, description, metadata);
  return card;
}

function createExternalIcon() {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 20 20");
  icon.setAttribute("fill", "none");
  icon.setAttribute("aria-hidden", "true");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M11 4h5v5m-1-4-7 7M14 11v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4");
  icon.append(path);
  return icon;
}

function createStarIcon() {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "m12 3 2.78 5.63 6.22.9-4.5 4.38 1.06 6.19L12 17.18l-5.56 2.92 1.06-6.19L3 9.53l6.22-.9L12 3Z");
  icon.append(path);
  return icon;
}