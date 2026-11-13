import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteSettings } from '../lib/site-config.ts';
test('default and preview deployments are not indexed',()=>{
 assert.equal(siteSettings({}).indexable,false);
 assert.equal(siteSettings({SITE_URL:'https://example.com',SITE_PUBLIC:'true',VERCEL_ENV:'preview'}).indexable,false);
});
test('only the exact value true enables indexing on production',()=>{
 for(const value of ['false','1','TRUE',''])assert.equal(siteSettings({SITE_URL:'https://example.com',SITE_PUBLIC:value,VERCEL_ENV:'production'}).indexable,false);
 assert.equal(siteSettings({SITE_URL:'https://example.com',SITE_PUBLIC:'true',VERCEL_ENV:'production'}).indexable,true);
});
test('production indexing requires an explicit HTTPS canonical origin',()=>{
 for(const env of [{SITE_PUBLIC:'true'},{SITE_PUBLIC:'true',SITE_URL:'http://example.com'},{SITE_URL:'https://example.com/path'},{SITE_URL:'https://user:password@example.com'}])assert.throws(()=>siteSettings(env));
 assert.equal(siteSettings({VERCEL_PROJECT_PRODUCTION_URL:'example.vercel.app'}).url.origin,'https://example.vercel.app');
});
