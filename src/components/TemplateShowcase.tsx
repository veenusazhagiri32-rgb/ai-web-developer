import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import {
  CATEGORY_DESCRIPTIONS,
  CATEGORY_IMAGES,
  STARTER_TEMPLATES,
  WEBSITE_CATEGORIES,
} from '../data/starterTemplates';
import type { WebsiteCategory } from '../types/website';

interface TemplateShowcaseProps {
  activeCategory: WebsiteCategory;
  onSelectTemplate: (category: WebsiteCategory) => void;
}

export function TemplateShowcase({
  activeCategory,
  onSelectTemplate,
}: TemplateShowcaseProps) {
  return (
    <section
      id="templates"
      className="border-b border-slate-200 bg-slate-50 py-16 sm:py-20 dark:border-slate-800/80 dark:bg-[#060B19]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-300">
            Starter Blueprints
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            Explore ready-made templates across every category
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
            Want to test how BuildSmart AI handles different industries? Load any starter layout in
            one click, then edit its words, colors, or cards directly in the preview.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {WEBSITE_CATEGORIES.map((category, idx) => {
            const template = STARTER_TEMPLATES[category];
            const isSelected = activeCategory === category;

            return (
              <motion.article
                key={category}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className={`group flex flex-col overflow-hidden rounded-2xl border transition-colors ${
                  isSelected
                    ? 'border-indigo-500 bg-white shadow-md dark:border-indigo-400/70 dark:bg-[#0F1733]'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1228] dark:hover:border-slate-700'
                }`}
              >
                <div className="relative aspect-video overflow-hidden bg-slate-100 dark:bg-slate-900">
                  <img
                    src={CATEGORY_IMAGES[category]}
                    alt={`${category} starter website visual`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent dark:from-[#0B1228]"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="text-xs font-medium text-indigo-600 dark:text-indigo-300">
                      {category} · {template.brandName}
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                      {template.heroHeadline}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                      {CATEGORY_DESCRIPTIONS[category]}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectTemplate(category)}
                    className="mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-indigo-500 hover:bg-indigo-600 hover:text-white dark:border-slate-700 dark:bg-[#111B3B] dark:text-slate-100 dark:hover:border-indigo-400/60 cursor-pointer"
                  >
                    <span>Load {category} Preview</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
