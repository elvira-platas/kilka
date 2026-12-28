/** Check translations and theme switching with all five ZIPs on disposable WordPress. */
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { runCLI } from '@wp-playground/cli';

const plugins = ['kilka-second-blog', 'kilka-exhibitions', 'kilka-reader', 'kilka-archive'];
const site = await runCLI({
  command: 'server', wp: 'https://wordpress.org/wordpress-7.1.5.zip', php: '8.4',
  port: 0, workers: 1, verbosity: 'quiet',
  'mount-before-install': [{ hostPath: resolve(process.argv[2] || 'dist'), vfsPath: '/packages' }],
  blueprint: { steps: [
    { step: 'defineWpConfigConsts', consts: {
      DISABLE_WP_CRON: true, AUTOMATIC_UPDATER_DISABLED: true, WP_HTTP_BLOCK_EXTERNAL: true,
    } },
    { step: 'installTheme', themeData: { resource: 'vfs', path: '/packages/kilka.zip' }, options: { activate: true } },
    ...plugins.map(name => ({
      step: 'installPlugin', pluginData: { resource: 'vfs', path: '/packages/' + name + '.zip' },
      options: { activate: true },
    })),
  ] },
});

async function php(code) {
  const result = await site.playground.run({ code: "<?php require '/wordpress/wp-load.php'; " + code });
  assert.equal(result.exitCode, 0, result.errors || result.text);
  assert.ok(result.httpStatusCode < 400, result.text);
  assert.equal(result.errors, '');
  return result.text;
}

const expected = {
  en_US: ['Menu', 'Back to top', 'Second Blog', 'Exhibitions', 'Image Space', 'Reading settings', 'Past exhibitions', 'Image'],
  ru_RU: ['Меню', 'Наверх', 'Второй блог', 'Выставки', 'Пространство изображения', 'Настройки чтения', 'Прошедшие выставки', 'Изображение'],
  // Only Reader has a bundled German catalog. Other components fall back to English.
  de_DE: ['Menu', 'Back to top', 'Second Blog', 'Exhibitions', 'Image Space', 'Leseeinstellungen', 'Past exhibitions', 'Image'],
};
try {
  for (const [locale, labels] of Object.entries(expected)) {
    // Allow selecting each locale without downloading core translations in CI.
    await php(`add_filter('get_available_languages', static fn() => ['en_US','ru_RU','de_DE']);
      update_option('WPLANG','${locale}');`);
    // A new request ensures the code is tested at normal plugin and theme startup.
    const data = JSON.parse(await php(String.raw`
      $block = WP_Block_Type_Registry::get_instance()->get_registered('kilka-exhibitions/image-space');
      $exhibition = get_post_type_object('kilka_exhibition')->labels;
      $script = wp_scripts()->registered['kilka-exhibitions-editor-blocks'];
      $js = json_decode(load_script_textdomain($script->handle, $script->textdomain, $script->translations_path), true);
      echo wp_json_encode([
          'locale' => get_locale(),
          'types' => get_taxonomy('world_note_type')->labels,
          'notices' => [$exhibition->item_published, $exhibition->item_published_privately,
              $exhibition->item_reverted_to_draft, $exhibition->item_trashed,
              $exhibition->item_scheduled, $exhibition->item_updated],
          'labels' => [__('Menu','kilka'), __('Back to top','kilka'), get_post_type_object('world_note')->labels->name,
              get_post_type_object('kilka_exhibition')->labels->name, $block->title,
              __('Reading settings','kilka-reader'), Kilka\Archive\settings()['after_label'],
              $js['locale_data']['messages']['Image'][0] ?? 'Image'],
          'plural' => array_map(static function($n) {
              return sprintf(_nx('%1$s comment on “%2$s”', '%1$s comments on “%2$s”', $n, 'comments title', 'kilka'), $n, 'X');
          }, [1,2,5,11,21]),
          'language' => [kilka_reader_ui_language('de-AT'),kilka_reader_ui_language('ru-RU'),
              kilka_reader_ui_language('en-GB'),kilka_reader_ui_language('ja','de_DE'),kilka_reader_ui_language('ja','ja')],
      ]);
    `));
    assert.equal(data.locale, locale);
    assert.deepEqual(data.labels, labels);
    const ru = locale === 'ru_RU';
    assert.equal(data.types.not_found, ru ? 'Типов записей не найдено.' : 'No entry types found.');
    assert.doesNotMatch(Object.values(data.types).join(' '), /\btags?\b|метк|меток/iu);
    assert.equal(data.notices[0], ru ? 'Выставка опубликована.' : 'Exhibition published.');
    for (const notice of data.notices) assert.match(notice, ru ? /выставк/iu : /exhibition/i);
    assert.deepEqual(data.language, ['de', 'ru', 'en', 'de', 'en']);
    if (locale === 'ru_RU') {
      const form = JSON.parse(await php(String.raw`
        wp_set_current_user(1);
        require_once ABSPATH . 'wp-admin/includes/admin.php';
        require_once WP_PLUGIN_DIR . '/kilka-archive/includes/admin.php';
        require_once WP_PLUGIN_DIR . '/kilka-archive/includes/actions.php';
        ob_start();
        Kilka\Archive\preferences();
        preg_match('/<input\b[^>]*name="create"[^>]*>/', ob_get_clean(), $create);
        $draft = wp_insert_post(['post_type'=>'page', 'post_status'=>'draft',
            'post_name'=>'archive', 'post_title'=>'Archive draft']);
        $dates = static fn($kind, $start, $end) => Kilka\Archive\problem(0, compact('kind','start','end'));
        echo wp_json_encode([
            $create[0] ?? '', get_page_by_path('archive')->ID === $draft,
            isset(Kilka\Archive\public_pages('page')[$draft]),
            $dates('story','',''), $dates('book','',''),
            $dates('show','','2026-01-01'), $dates('show','2026-01-02','2026-01-01'),
            _x('Cover page','Reading documents column heading','kilka-reader'),
            _x('Yes','Cover page enabled','kilka-reader'), _x('No','Cover page enabled','kilka-reader'),
            __('None','kilka-reader'),
        ]);
      `));
      const [createPage, ...fields] = form;
      assert.match(createPage, /type="checkbox"/);
      assert.doesNotMatch(createPage, /\bchecked\b/);
      assert.deepEqual(fields, [true, false, 'Укажите дату выпуска.', 'Укажите дату выпуска.',
        'Укажите первый и последний дни выставки.', 'Выставка не может закончиться раньше, чем началась.',
        'Обложка', 'Да', 'Нет', 'Нет']);
      console.log('PASS Archive page creation off by default, draft address, date validation and Reader cover translations');
      assert.deepEqual(data.plural, ['1 комментарий', '2 комментария', '5 комментариев', '11 комментариев', '21 комментарий']
        .map(s => s + ' к записи «X»'));
    }
    console.log('PASS', locale, 'theme, plugins, blocks, reader fallback');
  }

  await php(String.raw`
    // WordPress stores its built-in English default as an empty string.
    update_option('WPLANG','');
    update_option('kilka_archive_settings',['language'=>'ru','issues'=>'Author label']);
  `);
  const override = JSON.parse(await php(String.raw`
    $labels = Kilka\Archive\settings();
    echo wp_json_encode([get_locale(), $labels['exhibitions'], $labels['issues'], __('Menu', 'kilka')]);
  `));
  assert.deepEqual(override, ['en_US', 'Выставки', 'Author label', 'Menu']);
  console.log('PASS Archive override and saved labels');

  // Simulate a contributor adding a language outside the plugin on a live site.
  await php(String.raw`
    wp_mkdir_p(WP_LANG_DIR . '/plugins');
    copy(WP_PLUGIN_DIR . '/kilka-reader/languages/kilka-reader-ru_RU.mo',
        WP_LANG_DIR . '/plugins/kilka-reader-fr_FR.mo');
    $id = wp_insert_post(['post_type'=>'page', 'post_title'=>'Test', 'post_status'=>'publish',
        'meta_input'=>['_wp_page_template'=>KILKA_READER_TEMPLATE, '_kilka_reader_language'=>'fr']]);
    update_option('kilka_reader_test_id', $id);
  `);
  const custom = JSON.parse(await php(String.raw`
    query_posts(['page_id'=>get_option('kilka_reader_test_id')]);
    do_action('wp');
    echo wp_json_encode([kilka_reader_ui_language(), __('Reading settings', 'kilka-reader'),
        __('Menu', 'kilka'), get_locale()]);
  `));
  assert.deepEqual(custom, ['fr', 'Настройки чтения', 'Menu', 'en_US']);
  console.log('PASS additional site catalog, public reader and site language isolation');

  await php(`update_post_meta(get_option('kilka_reader_test_id'), '_kilka_reader_language', 'de');`);
  const legacy = JSON.parse(await php(String.raw`
    query_posts(['page_id'=>get_option('kilka_reader_test_id')]);
    do_action('wp');
    echo wp_json_encode([kilka_reader_ui_language(), __('Close reader','kilka-reader'),
        __('Reading settings','kilka-reader'), __('Menu','kilka'), get_locale()]);
  `));
  assert.deepEqual(legacy, ['de', 'Leseansicht schließen', 'Leseeinstellungen', 'Menu', 'en_US']);
  console.log('PASS existing German Reader controls on an English site');

  async function page(url, status = 200) {
    const response = await site.playground.request({ url });
    assert.equal(response.httpStatusCode, status, url);
    return response.text;
  }

  // A missing theme setting covers both a new installation and a 1.4.0 upgrade.
  const discussion = await php(`
    $id = wp_insert_post(['post_type'=>'post', 'post_status'=>'publish',
        'post_title'=>'Discussion', 'comment_status'=>'open']);
    wp_insert_comment(['comment_post_ID'=>$id, 'comment_author'=>'Reader',
        'comment_author_email'=>'reader@example.invalid', 'comment_content'=>'Test comment', 'comment_approved'=>1]);
    echo wp_make_link_relative(get_permalink($id));
  `);
  for (const [siteAllows, themeAllows, visible] of [[1, null, false], [1, true, true], [0, true, false], [1, false, false]]) {
    await php(`update_option('show_avatars', '${siteAllows}');` +
      (themeAllows === null ? "remove_theme_mod('kilka_show_comment_avatars');"
        : `set_theme_mod('kilka_show_comment_avatars', ${themeAllows});`));
    const html = await page(discussion);
    const list = html.match(/<ol class="comment-list[^"]*">[\s\S]*?<\/ol>/)?.[0] || '';
    assert.ok(list.includes('Test comment') && html.includes('id="commentform"'));
    assert.equal(list.includes('kilka-comment-avatars'), visible);
    assert.equal(list.includes('gravatar.com/avatar/'), visible);
    assert.equal(await php("echo (int) get_option('show_avatars');"), String(siteAllows));
  }
  console.log('PASS comment avatars respect both Kilka and WordPress settings');

  // A Second Blog search can also be a post type archive. Check the rendered
  // templates with and without results, including both ends of the footnote.
  await php(`set_theme_mod('kilka_second_blog_description', 'Introduction');
    set_theme_mod('kilka_second_blog_source_note', 'Test source');`);
  const empty = await page('/?post_type=world_note');
  const message = empty.match(/<section class="no-results[\s\S]*?<\/section>/)?.[0] || '';
  assert.match(message, /There are no posts here yet\./);
  assert.doesNotMatch(message, /<form|Nothing found/);
  const noResult = await page('/?post_type=world_note&s=missing');
  assert.ok(noResult.includes('No results found.') && !noResult.includes('There are no posts here yet.'));
  assert.ok((await page('/?page_id=999999', 404)).includes('Error 404'));
  await php(`wp_insert_post(['post_type'=>'world_note', 'post_status'=>'publish', 'post_title'=>'FindMe']);`);
  const search = '/?post_type=world_note&s=FindMe';
  const match = await page(search);
  assert.ok(match.includes('FindMe') && !match.includes('No results found.'));
  for (const html of [empty, noResult, match]) {
    for (const id of ['second-blog-source-marker', 'second-blog-source-note']) {
      assert.equal(html.split('id="' + id + '"').length, 2, id);
      assert.ok(html.includes('href="#' + id + '"'), id);
    }
  }
  await php("remove_theme_mod('kilka_second_blog_description');");
  const standalone = await page(search);
  assert.ok(standalone.includes('Test source') && !standalone.includes('#second-blog-source-marker'));
  console.log('PASS empty blog, search, source links and 404');

  // A Russian archive on an English site must leave dates and titles in the
  // document language. A return link can differ from the Reader toolbar.
  const [archiveUrl, storyUrl] = JSON.parse(await php(String.raw`
    $page = wp_insert_post(['post_type'=>'page', 'post_status'=>'publish', 'post_title'=>'Index']);
    update_option('kilka_archive_settings', ['page'=>$page, 'language'=>'ru']);
    $id = get_option('kilka_reader_test_id');
    update_post_meta($id, '_kilka_reader_language', 'ru');
    update_post_meta($id, Kilka\Archive\RELEASE, ['kind'=>'story', 'end'=>'2026-11-20', 'cover'=>0]);
    echo wp_json_encode([wp_make_link_relative(get_permalink($page)),
        wp_make_link_relative(add_query_arg('via', 'archive', get_permalink($id)))]);
  `));
  const archive = await page(archiveUrl);
  assert.ok(archive.includes('lang="en-US"') && archive.includes('November 20, 2026'));
  const main = archive.match(/<main[^>]*>/)?.[0] || '';
  assert.match(main, /class="ka-main"/);
  assert.doesNotMatch(main, /lang=/);
  assert.ok(archive.includes('class="ka-format" lang="ru">Рассказ'));
  await php("update_option('kilka_archive_settings', ['page'=>get_option('kilka_archive_settings')['page']]);");
  const reader = await page(storyUrl);
  assert.ok(reader.includes('class="kilka-reader-dock" lang="ru"'));
  assert.match(reader, /<h1\b[^>]* lang="ru">Test<\/h1>/);
  const back = reader.match(/<a [^>]*class="kilka-reader-return"[^>]*>/)?.[0] || '';
  assert.match(back, /aria-label="New Year editions"/);
  assert.match(back, /lang="en-US"/);
  console.log('PASS Archive labels, site dates and Reader return language');

  // Removing a scroll in a draft must never describe the published show as open.
  await php(String.raw`
    $show = wp_insert_post(['post_type'=>'kilka_exhibition','post_title'=>'Snow','post_status'=>'publish']);
    $image = wp_insert_attachment(['post_mime_type'=>'image/png','post_title'=>'Scroll'],
        wp_upload_dir()['path'].'/scroll.png');
    update_post_meta($show, Kilka\Archive\RELEASE, ['kind'=>'show','scroll'=>$image,'cover'=>$image,
        'start'=>'2026-01-01','end'=>'2026-01-02','mobile'=>0]);
    update_option('kilka_test_show', $show);
    $entries = [];
    foreach (['Day One'=>'', ''=>'', 'Day Two'=>' Read this'] as $title=>$custom) {
      $entries[] = wp_insert_post(['post_type'=>'world_note','post_status'=>'publish','post_title'=>$title,
          'post_content'=>'First<!--more'.$custom.'-->Last']);
    }
    update_option('kilka_test_entries', $entries);
  `);
  for (const locale of ['en_US','ru_RU']) {
    await php(`add_filter('get_available_languages', static fn() => ['en_US','ru_RU']);
      update_option('WPLANG','${locale}');`);
    const result = JSON.parse(await php(String.raw`
      require_once WP_PLUGIN_DIR.'/kilka-archive/includes/actions.php';
      $show_id = get_option('kilka_test_show');
      $show = Kilka\Archive\published($show_id);
      $book = ['kind'=>'book','end'=>$show['end'],'cover'=>$show['cover']];
      $errors = [
        Kilka\Archive\problem($show_id, ['scroll'=>0] + $show),
        Kilka\Archive\problem($show_id, ['mobile'=>999999] + $show),
        Kilka\Archive\problem(0, ['stories'=>[]] + $book),
        Kilka\Archive\problem(0, ['stories'=>[$show_id]] + $book),
      ];
      $links = [];
      $untitled = [];
      query_posts(['post_type'=>'world_note','post__in'=>get_option('kilka_test_entries')]);
      while (have_posts()) {
        the_post();
        $title = get_the_title();
        foreach ('' === $title ? ['text', 'text_arrow', 'arrow'] : ['arrow'] as $format) {
          update_post_meta(get_the_ID(), '_kilka_world_note_more_format', $format);
          ob_start();
          get_template_part('template-parts/content');
          $html = ob_get_clean();
          if (preg_match('/<a [^>]*class="more-link [^"]*format-'.$format.'"[^>]*>(.*?)<\/a>/s', $html, $link)) {
            $label = html_entity_decode(trim(wp_strip_all_tags($link[1])), ENT_QUOTES | ENT_HTML5);
            if ('' === $title) $untitled[] = $label;
            else $links[$title] = $label;
          }
        }
        if ('' === $title) $untitled[] = wp_strip_all_tags(kilka_get_continue_reading_screen_reader_text(get_the_ID()));
      }
      echo wp_json_encode([Kilka\Archive\closed($show_id), $errors, $links, $untitled]);
    `));
    const [closed, errors, links, untitled] = result;
    const ru = locale === 'ru_RU';
    assert.ok(closed);
    assert.match(errors[0], ru ? /основной свиток/ : /main scroll/);
    assert.match(errors[1], ru ? /для телефона/ : /phone scroll/);
    assert.doesNotMatch(errors.join(' '), /осталась открытой|before closing/);
    assert.match(errors[2], ru ? /хотя бы один рассказ/ : /at least one story/);
    assert.match(errors[3], ru ? /без защиты паролем/ : /unprotected/);
    assert.equal(links['Day One'], ru ? 'Читать далее «Day One»' : 'Continue reading “Day One”');
    assert.deepEqual(untitled, Array(4).fill(ru ? 'Читать далее' : 'Continue reading'));
    assert.equal(links['Day Two'], 'Read this: Day Two');
    console.log('PASS', locale, 'Archive validation and Second Blog arrow labels');
  }

  // A different theme uses Reader's fallback template. Keep the full text language.
  await php("switch_theme('twentytwentyfive'); update_post_meta(get_option('kilka_reader_test_id'), '_kilka_reader_language', 'en-GB');");
  assert.match(await page(storyUrl), /<h1 lang="en-GB">Test<\/h1>/);
  await php("delete_post_meta(get_option('kilka_reader_test_id'), '_kilka_reader_language');");
  assert.match(await page(storyUrl), /<h1>Test<\/h1>/);
  console.log('PASS reading title language in both templates and site fallback');

  // A 200 response alone misses WordPress's legacy header/footer fallback.
  // Test an empty page first, then check that its introduction renders only once.
  const checkFrame = html => {
    assert.match(html, /<header\b[\s\S]*?wp-block-navigation[\s\S]*?<\/header>/);
    assert.match(html, /<footer\b[^>]*wp-block-template-part/);
    assert.equal(html.split('class="ka-main"').length, 2);
    assert.equal((html.match(/<main\b/g) || []).length, 1);
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
  };
  checkFrame(await page(archiveUrl));
  const urls = JSON.parse(await php(String.raw`
    wp_set_current_user(1);
    $index = Kilka\Archive\settings()['page'];
    wp_update_post(['ID'=>$index, 'post_content'=>'<!-- wp:paragraph --><p>Welcome123</p><!-- /wp:paragraph -->']);
    $show = get_option('kilka_test_show');
    $story = (int) get_option('kilka_reader_test_id');
    $book = wp_insert_post(['post_type'=>'page', 'post_status'=>'publish', 'post_title'=>'Internal title']);
    update_post_meta($book, Kilka\Archive\RELEASE, ['kind'=>'book', 'title'=>'Winter123', 'stories'=>[$story],
        'end'=>'2026-12-15', 'cover'=>0]);
    $note = get_option('kilka_test_entries')[0];
    update_post_meta($note, '_kilka_note_title_font', 'kelly');
    $open = wp_insert_post(['post_type'=>'kilka_exhibition', 'post_status'=>'publish', 'post_title'=>'Open',
        'post_content'=>'<!-- wp:kilka-exhibitions/sequence --><div>Sequence123</div><!-- /wp:kilka-exhibitions/sequence -->',
        'meta_input'=>['kilka_exhibition_creator'=>'Creator123']]);
    $link = static fn($id) => wp_make_link_relative(get_permalink($id));
    echo wp_json_encode(['section'=>add_query_arg('ka_section','new-year',$link($index)),
        'book'=>$link($book), 'show'=>$link($show), 'open'=>$link($open), 'openId'=>$open, 'note'=>$link($note),
        'chapter'=>add_query_arg('ka_issue',$book,$link($story))]);
  `));
  const index = await page(archiveUrl);
  checkFrame(index);
  assert.equal(index.split('Welcome123').length, 2);
  for (const [key, expected] of [['section', 'ka-section-title'], ['book', 'id="contents"'], ['show', 'ka-scroll']]) {
    const html = await page(urls[key]);
    checkFrame(html);
    assert.ok(html.includes(expected) && !html.includes('Welcome123'), key);
  }
  const chapterBack = (await page(urls.chapter)).match(/<a [^>]*class="kilka-reader-return"[^>]*>/)?.[0] || '';
  assert.ok(chapterBack.includes(urls.book + '#contents'), chapterBack);
  assert.match(await page(urls.note), /<h1\b[^>]*data-kilka-note-title-font="kelly"/);
  assert.match(await page(urls.open), /<details class="kilka-exhibition-credits"><summary>Сведения о выставке<\/summary>[\s\S]*?Creator123/);
  await php(`update_post_meta(${urls.openId}, 'kilka_exhibition_information_panel', false);`);
  assert.doesNotMatch(await page(urls.open), /kilka-exhibition-credits|Creator123/);
  await php("switch_theme('kilka');");
  assert.match(await page(archiveUrl), /<main [^>]*class="ka-main">[\s\S]*?Welcome123/);
  assert.match(await page(urls.book), /<h1>Winter123<\/h1>/);
  assert.doesNotMatch(await page(urls.open), /class="kilka-exhibition__information-toggle"|Creator123/);
  await php(`update_post_meta(${urls.openId}, 'kilka_exhibition_information_panel', true);`);
  const original = await page(urls.open);
  assert.ok(original.includes('kilka-exhibition__information-toggle') && !original.includes('kilka-exhibition-credits'));
  console.log('PASS Archive navigation, collections, Reader, Second Blog and Exhibitions across theme changes');
} finally {
  await site[Symbol.asyncDispose]();
}
