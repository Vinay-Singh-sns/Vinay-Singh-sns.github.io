# Vinay Singh — Portfolio

Live website: https://vinay-singh-sns.github.io/

A responsive personal portfolio for internship, research and placement applications. Built with HTML, CSS and JavaScript; no framework, dependency installation or build step is required.

## Edit content

- `index.html`: introduction, project summaries, experience, skills, education, achievements and contact details.
- `projects.json`: project detail dialogs. Keep matching project summaries in `index.html` in sync.
- `styles.css`: palette, layout, typography and responsive rules.
- `assets/Vinay-Singh-Resume.pdf`: replace this file to update the downloadable CV.
- `assets/`: optimised photographs, local font and original contour artwork.

## Preview

Run `python3 -m http.server 8765` in this directory, then open http://localhost:8765. A web server is necessary for project details because they load `projects.json`.

## Deployment

GitHub Pages serves the root of the `main` branch. Push updates to `main` to publish them. `.nojekyll` keeps the static files unchanged.

## Content and design notes

Professional details come from the supplied CV and public project repositories. LinkedIn is intentionally omitted because the supplied CV contains a placeholder URL. Education is shown as September 2024–present because an exact graduation date was not supplied. No proficiency percentages or invented testimonials are used.

Design reference: https://www.nidar.org.in/team-dashboard — the unauthenticated route redirected to the login screen. The visible reference uses #6DB349 green, #231F20 text, Bebas Neue headings and a system sans-serif body. This portfolio uses original layout and contour artwork, with that palette and heading font.

Portfolio structure was informed by Oxford's guidance: https://www.ox.ac.uk/careers/careers-guidance/job-search-and-applications/writing-applications/creative-portfolios-cvs-and-applications — prioritise relevant work, concise project context, individual contributions, experience and easy contact/CV access.

Bebas Neue is distributed under the SIL Open Font License; see `assets/FONT-LICENSE.txt`. Project photos and the portrait are supplied personal materials. No NIDAR logo or proprietary artwork is included.

## Included interactions

Project category filters; accessible modal project notes with Escape-to-close and focus restoration; mobile navigation; scroll-aware section navigation; email copying with an error fallback; reduced-motion support; PDF download and direct viewing.
