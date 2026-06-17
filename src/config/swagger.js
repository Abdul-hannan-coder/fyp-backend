'use strict';
const path = require('path');
const fs = require('fs');
const yaml = require('js-yaml');

/**
 * Loads and merges split OpenAPI spec files into a single document.
 * 
 * Structure:
 *   backend/openapi/
 *     index.yaml        — main file (info, servers, tags)
 *     paths/
 *       auth.yaml       — auth & admin user management paths
 *       students.yaml   — student management paths
 *       rooms.yaml      — room management paths (module 3)
 *     components/
 *       schemas.yaml    — all request/response schemas
 *       responses.yaml  — shared response definitions
 */
const loadOpenApiSpec = () => {
  const baseDir = path.join(__dirname, '..', '..', 'openapi');

  // Load main index
  const indexPath = path.join(baseDir, 'index.yaml');
  const spec = yaml.load(fs.readFileSync(indexPath, 'utf8'));

  // Load and merge all path files
  const pathsDir = path.join(baseDir, 'paths');
  if (fs.existsSync(pathsDir)) {
    spec.paths = spec.paths || {};
    const pathFiles = fs.readdirSync(pathsDir).filter(f => f.endsWith('.yaml')).sort();
    for (const file of pathFiles) {
      const pathContent = yaml.load(fs.readFileSync(path.join(pathsDir, file), 'utf8'));
      if (pathContent) {
        Object.assign(spec.paths, pathContent);
      }
    }
  }

  // Load and merge component files
  const componentsDir = path.join(baseDir, 'components');
  if (fs.existsSync(componentsDir)) {
    spec.components = spec.components || {};
    const componentFiles = fs.readdirSync(componentsDir).filter(f => f.endsWith('.yaml'));
    for (const file of componentFiles) {
      const content = yaml.load(fs.readFileSync(path.join(componentsDir, file), 'utf8'));
      if (content) {
        // Merge each top-level key (schemas, responses, securitySchemes, etc.)
        for (const [key, value] of Object.entries(content)) {
          spec.components[key] = { ...(spec.components[key] || {}), ...value };
        }
      }
    }
  }

  return spec;
};

module.exports = { loadOpenApiSpec };
