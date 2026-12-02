import { useEffect } from 'react'

const SITE_URL = 'https://auth.maxansistemas.com'

interface PageMeta {
  title: string
  description: string
  path: string | null
  robots?: string
}

function setMeta(name: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.name = name
    document.head.appendChild(element)
  }
  element.content = content
}

function setProperty(property: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[property="${property}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute('property', property)
    document.head.appendChild(element)
  }
  element.content = content
}

function setCanonical(path: string | null): void {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!path) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement('link')
    element.rel = 'canonical'
    document.head.appendChild(element)
  }
  element.href = `${SITE_URL}${path}`
}

export function usePageMeta({
  title,
  description,
  path,
  robots = 'index, follow',
}: PageMeta): void {
  useEffect(() => {
    document.title = title
    setMeta('description', description)
    setMeta('robots', robots)
    setProperty('og:title', title)
    setProperty('og:description', description)
    setProperty('og:url', path ? `${SITE_URL}${path}` : SITE_URL)
    setMeta('twitter:title', title)
    setMeta('twitter:description', description)
    setCanonical(path)
  }, [title, description, path, robots])
}
