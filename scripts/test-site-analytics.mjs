import assert from 'node:assert/strict';
import { createSiteAnalytics, describePage, isProductionAnalyticsHost } from '../src/analytics/site.mjs';

assert.equal(isProductionAnalyticsHost('vikramkangotra.com', 'production'), true);
assert.equal(isProductionAnalyticsHost('vikram-kangotra.github.io', 'production'), true);
assert.equal(isProductionAnalyticsHost('vikramkangotra.com', 'development'), false);
assert.equal(isProductionAnalyticsHost('vikramkangotra.com.example.org', 'production'), false);
assert.equal(isProductionAnalyticsHost('127.0.0.1', 'production'), false);

const commands = [];
const analytics = createSiteAnalytics((...args) => commands.push(args));
const site = 'https://vikramkangotra.com';
const pages = () => commands.filter(([command, name]) => command === 'event' && name === 'page_view');
assert.equal(analytics.event('signal_start', { path_type: 'cold', discovery: 'unprompted' }), false);
assert.equal(analytics.pageView(site+'/?utm_source=release&q=private%40example.org&utm_term=private%40example.org#about', {
  title: 'Home', referrer: 'https://referrer.test/private?email=secret',
}), true);
assert.equal(pages()[0][2].page_location, site+'/?utm_source=release');
assert.equal(pages()[0][2].page_referrer, 'https://referrer.test');
assert.equal(analytics.pageView(site+'/#stories'), false);
assert.equal(analytics.pageView(site+'/blogs?q=private', {title:'Writing'}), true);
assert.equal(analytics.pageView(site+'/blogs/?q=different&topic=Rust'), false);
assert.equal(analytics.pageView(site+'/blogs/before-the-operating-system', {title:'Before the operating system'}), true);
assert.equal(pages()[2][2].page_referrer, site+'/blogs');
assert.equal(pages()[2][2].content_id, 'before-the-operating-system');
assert.equal(analytics.event('article_bookmark', {content_id:'before-the-operating-system', result:'saved', raw_query:'private'}), true);
assert.equal(analytics.event('article_bookmark', {content_id:'private@example.com', result:'saved'}), false);
assert.equal(analytics.event('writing_search', {placement:'archive', result_count:0}), true);
assert.equal(analytics.event('signal_result', {path_type:'cold', result:'fallback'}), true);
assert.equal(analytics.event('signal_hint_shown', {placement:'home'}), true);
assert.equal(analytics.event('signal_start', {path_type:'cold', discovery:'after_hint'}), true);
assert.equal(analytics.event('signal_start', {path_type:'cold', discovery:'autoplay'}), true);
assert.equal(commands.at(-1)[2].discovery, 'autoplay');
assert.equal(analytics.event('constructor'), false);
assert.equal(analytics.event('anything_else', {}), false);
assert.equal(analytics.pageView(site+'/blogs', {title:'Writing'}), true);
assert.equal(analytics.pageView(site+'/blogs', {title:'Writing', restored:true}), true);
assert.equal(analytics.pageView(site+'/user-entered-url', {route:'/404', title:'bad input'}), true);
assert.equal(pages().at(-1)[2].page_location, site+'/404');
assert.equal(pages().at(-1)[2].page_title, 'Page not found');
assert.equal(JSON.stringify(commands).includes('private'), false);
assert.deepEqual(describePage('/learn/os/playground', '/learn/os/playground'), {path:'/learn/os/playground',site_section:'playground'});
assert.deepEqual(describePage('/learn/os/reference/cpu', '/learn/os/reference/[topic]'), {
  path:'/learn/os/reference/cpu',site_section:'reference',content_id:'cpu',
});
console.log('PASS GA hosts, page view deduplication, back/restore, attribution, route metadata, and event payload filtering.');
