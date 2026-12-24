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
		order: z.number()
	})
})

export const collections = { projects }
