import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const projects = defineCollection({
	loader: glob({ pattern: '**/*.mdx', base: './src/content/projects' }),
	schema: z.object({
		title: z.string(),
		date: z.string(),
		caption: z.string(),
		summary: z.string(),
		tags: z.array(z.string()),
		projectImage: z.string(),
		order: z.number(),
		// The two entries ported from .svelte bring their own <article> and page styles;
		// the frozen build never wrapped them in the markdown layout.
		standalone: z.boolean().default(false),
		// The frozen build's detail pages carry the date their markdown frontmatter had,
		// which is not always the date published in projects.json (zgear differs).
		pageDate: z.string().optional()
	})
})

export const collections = { projects }
