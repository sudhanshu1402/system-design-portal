import { Frame } from './src/labs/Portal'
import { useConfig } from 'nextra-theme-docs'

const SITE = 'Sudhanshu Singh'

export default {
  main: Frame,
  docsRepositoryBase: 'https://github.com/sudhanshu1402/system-design-portal/tree/main',
  // nextra 3 dropped useNextSeoProps; its default head hardcodes "– Nextra".
  head: function Head() {
    const { title, frontMatter } = useConfig()
    const pageTitle = title ? `${title} – ${SITE}` : SITE
    const description = frontMatter.description
    return (
      <>
        <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath fill='%23fa5825' d='M0 8 8 0h24L22 10H10l12 12h10l-10 10H0l10-10h3L0 9Z M22 12h10v8H22z'/%3E%3C/svg%3E" />
        <title>{pageTitle}</title>
        <meta property="og:title" content={pageTitle} />
        {description && <meta name="description" content={description} />}
        {description && <meta property="og:description" content={description} />}
      </>
    )
  },
}
