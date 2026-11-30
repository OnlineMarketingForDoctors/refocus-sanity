import type { StructureResolver } from 'sanity/structure'

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.listItem().title('Site settings').id('siteSettings').child(S.document().schemaType('siteSettings').documentId('siteSettings')),
      S.divider(),
      S.documentTypeListItem('page').title('Pages'),
      S.documentTypeListItem('hub').title('Hubs'),
      S.documentTypeListItem('service').title('Services'),
      S.documentTypeListItem('post').title('Blog posts'),
      S.divider(),
      S.documentTypeListItem('person').title('Team'),
      S.documentTypeListItem('testimonial').title('Reviews'),
      S.documentTypeListItem('priceGroup').title('Price groups'),
      S.documentTypeListItem('priceItem').title('Prices'),
      S.divider(),
      S.documentTypeListItem('category').title('Blog categories'),
      S.documentTypeListItem('promo').title('Promo banners'),
      S.documentTypeListItem('redirect').title('Redirects'),
    ])
