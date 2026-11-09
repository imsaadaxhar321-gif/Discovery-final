/**
 * Subcategories Module
 * Fetches categories + subcategories from Supabase and provides rendering utilities.
 * This replaces all hardcoded subcategory HTML with dynamic database-driven content.
 */

import { supabase } from './supabase-client.js';

/**
 * Fetch all categories with their subcategories
 * @returns {Promise<Array>} Array of categories with nested subcategories
 */
export async function fetchCategoriesWithSubcategories() {
  try {
    const { data: categories, error: catError } = await supabase
      .from('categories')
      .select('id, name, slug, created_at')
      .order('id', { ascending: true });

    if (catError) throw catError;

    const { data: subcategories, error: subError } = await supabase
      .from('subcategories')
      .select('id, category_id, name, slug, created_at')
      .order('category_id', { ascending: true });

    if (subError) throw subError;

    // Group subcategories by category_id
    return categories.map(cat => ({
      ...cat,
      subcategories: subcategories.filter(sub => sub.category_id === cat.id)
    }));
  } catch (error) {
    console.error('Error fetching categories with subcategories:', error);
    return [];
  }
}

/**
 * Fetch subcategories for a specific category
 * @param {string} categorySlug - The slug of the category
 * @returns {Promise<Array>} Array of subcategories
 */
export async function fetchSubcategoriesByCategory(categorySlug) {
  try {
    const { data: category, error: catError } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', categorySlug)
      .single();

    if (catError) throw catError;

    const { data: subcategories, error: subError } = await supabase
      .from('subcategories')
      .select('*')
      .eq('category_id', category.id)
      .order('id', { ascending: true });

    if (subError) throw subError;

    return subcategories;
  } catch (error) {
    console.error(`Error fetching subcategories for ${categorySlug}:`, error);
    return [];
  }
}

/**
 * Render the Explore mega menu HTML dynamically
 * @param {Array} categoriesWithSubs - Output from fetchCategoriesWithSubcategories()
 * @returns {string} HTML for the mega menu grid
 */
export function renderExploreMegaMenu(categoriesWithSubs) {
  let html = '<div class="max-w-max-width mx-auto grid grid-cols-5 gap-y-10 gap-x-8">';

  categoriesWithSubs.forEach(category => {
    if (!category.subcategories || category.subcategories.length === 0) {
      return; // Skip categories with no subcategories
    }

    html += `<div class="space-y-4 max-h-[400px] overflow-y-auto">`;
    html += `<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2">`;
    html += `<a href="categories/${category.slug}.html" class="hover:text-primary transition-colors">${category.name}</a></h4>`;
    html += `<ul class="space-y-2">`;

    category.subcategories.forEach(sub => {
      html += `<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" `;
      html += `href="categories/${category.slug}.html">${sub.name}</a></li>`;
    });

    html += `</ul></div>`;
  });

  html += '</div>';
  return html;
}

/**
 * Render subcategory section headers for a category page
 * Formats as grouped sections with proper styling
 * @param {Array} subcategories - Array of subcategories for the category
 * @returns {Array} Array of header objects with name and slug
 */
export function renderCategoryPageSubcategories(subcategories) {
  return subcategories.map(sub => ({
    name: sub.name,
    slug: sub.slug,
    id: sub.id
  }));
}

/**
 * Create a subcategory section header HTML for category pages
 * @param {Object} subcategory - Single subcategory object
 * @param {number} index - Index for grouping (used for spacing)
 * @returns {string} HTML header element
 */
export function createSubcategorySectionHeader(subcategory, index = 0) {
  const classes = index > 0 ? 'font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2 mt-6' : 'font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2';
  return `<h3 class="${classes}">${subcategory.name}</h3>`;
}
