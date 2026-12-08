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
      S.divider(),
      S.documentTypeListItem('post').title('Blog posts'),
      S.documentTypeListItem('category').title('Blog categories'),
      S.divider(),
      S.documentTypeListItem('person').title('Team'),
      S.documentTypeListItem('testimonial').title('Reviews'),
      S.documentTypeListItem('priceItem').title('Prices'),
    ])
