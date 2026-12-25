import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'

export const GET: APIRoute = async () => {
	const projects = (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order)
	const body = projects.map((entry) => ({
		meta: {
			title: entry.data.title,
			date: entry.data.date,
			caption: entry.data.caption,
			tags: entry.data.tags,
			summary: entry.data.summary,
			projectImage: entry.data.projectImage
		},
		path: `/projects/${entry.id}/`
	}))
	return new Response(JSON.stringify(body, null, '\t'), {
		headers: { 'Content-Type': 'application/json' }
	})
}
