import {siteSettings} from '@/lib/site-config';
import {pages, socialProfiles, type Page} from '@/lib/page-info';

export function StructuredData({page}:{page:Page}) {
  const {origin} = siteSettings().url;
  const home = origin + '/';
  const person = origin + '/profile#person';
  const website = home + '#website';
  const graph: Record<string, unknown>[] = [];
  if (page === 'home') {
    graph.push({'@type':'WebSite', '@id':website, url:home, name:'細野幸一 公式サイト',
      alternateName:'Koichi Hosono', inLanguage:'ja', about:{'@id':person}});
  } else {
    const url = home + page;
    graph.push({'@type':'BreadcrumbList', itemListElement:[
      {'@type':'ListItem', position:1, name:'ホーム', item:home},
      {'@type':'ListItem', position:2, name:pages[page].title.split('｜')[0], item:url},
    ]});
    if (page === 'profile') {
      graph.push({'@type':'ProfilePage', '@id':url+'#profile', url, inLanguage:'ja',
        isPartOf:{'@id':website}, mainEntity:{'@id':person}},
        {'@type':'Person', '@id':person, name:'細野幸一', alternateName:'Koichi Hosono',
          jobTitle:['打楽器奏者','ドラマー'], url, image:home+'images/0-1600.webp', sameAs:Object.values(socialProfiles)});
    }
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:
    JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}}/>;
}
