<?php
/**
 * Kilka Theme Customizer
 *
 * @package Kilka
 */

/**
 * Get the site-title fonts supported by the theme.
 *
 * @return array
 */
function kilka_get_site_title_font_choices() {
	return array(
		'system-ui' => __( 'System UI (Default)', 'kilka' ),
		'Shafarik'  => __( 'Shafarik', 'kilka' ),
	);
}

/**
 * Limit the site-title font to fonts supported by the theme.
 *
 * @param string $value Requested font name.
 * @return string
 */
function kilka_sanitize_site_title_font( $value ) {
	// Do not read theme mods here: Customizer preview calls this sanitizer.
	$fonts = array( 'system-ui', 'Shafarik' );
	return is_string( $value ) && in_array( $value, $fonts, true ) ? $value : 'system-ui';
}

/** Restrict announcement typography without reading previewed settings. */
function kilka_sanitize_announcement_font( $value ) {
	return in_array( $value, array( 'system-ui', 'kelly-slab' ), true ) ? $value : 'system-ui';
}

/**
 * Limit the Continue Reading button format to supported values.
 *
 * @param string $value Requested button format.
 * @return string
 */
function kilka_sanitize_continue_reading_format( $value ) {
	$allowed_formats = array( 'text', 'arrow', 'text_arrow' );

	return in_array( $value, $allowed_formats, true ) ? $value : 'arrow';
}

/**
 * Limit the Continue Reading font weight to supported values.
 *
 * @param string $value Requested font weight.
 * @return string
 */
function kilka_sanitize_continue_reading_weight( $value ) {
	$allowed_weights = array( '300', '400', '500', '600', '700', '800' );

	return in_array( (string) $value, $allowed_weights, true ) ? (string) $value : '400';
}

/**
 * Accept only complete, real calendar dates; an empty date is unbounded.
 *
 * @param string $value Requested date in YYYY-MM-DD format.
 * @return string Valid date or an empty string.
 */
function kilka_sanitize_announcement_date( $value ) {
	if ( ! is_string( $value ) || ! preg_match( '/\A([0-9]{4})-([0-9]{2})-([0-9]{2})\z/', $value, $parts ) ) {
		return '';
	}

	return checkdate( (int) $parts[2], (int) $parts[3], (int) $parts[1] ) ? $value : '';
}

/** Register independent, optional images without replacing the core site logo setting. */
function kilka_customize_section_logos( $wp_customize ) {
	$sections = array( 'blog' => __( 'Main Blog Logo', 'kilka' ) );
	if ( function_exists( 'Kilka\Archive\archive_url' ) ) {
		$sections['archive'] = __( 'Archive Logo', 'kilka' );
	}
	foreach ( $sections as $section => $title ) {
		$prefix = 'kilka_' . $section . '_logo_';
		$wp_customize->add_section( $prefix . 'section', array(
			'title'       => $title,
			'panel'       => 'kilka_theme_options_panel',
			'priority'    => 'blog' === $section ? 26 : 27,
			'description' => ( 'blog' === $section
				? __( 'In the main blog, the centered logo links to the home page. To show the site title, remove both images, enter a site title and enable its display.', 'kilka' )
				: __( 'Shown above the sections on the archive index only.', 'kilka' )
			) . ' ' . __( 'One image works in both schemes. Choose two to switch automatically.', 'kilka' ),
		) );
		foreach ( array( 'light', 'dark' ) as $scheme ) {
			$id = $prefix . $scheme;
			$wp_customize->add_setting( $id, array(
				'default'           => 0,
				'sanitize_callback' => 'kilka_logo_attachment',
			) );
			$wp_customize->add_control( new WP_Customize_Media_Control( $wp_customize, $id, array(
				'label'     => 'light' === $scheme ? __( 'Light scheme image', 'kilka' ) : __( 'Dark scheme image', 'kilka' ),
				'section'   => $prefix . 'section',
				'mime_type' => 'image',
			) ) );
		}
		foreach ( kilka_logo_sizes( $section ) as $device => $default ) {
			$id  = $prefix . $device;
			$max = kilka_logo_size_limit( $device );
			$wp_customize->add_setting( $id, array(
				'default'           => $default,
				'transport'         => 'postMessage',
				'sanitize_callback' => static function ( $value ) use ( $max ) {
					return min( $max, max( 24, (int) $value ) );
				},
			) );
			$wp_customize->add_control( $id, array(
				'label'       => 'mobile' === $device ? __( 'Phone size (px)', 'kilka' ) : __( 'Desktop size (px)', 'kilka' ),
				'section'     => $prefix . 'section',
				'type'        => 'range',
				'input_attrs' => array( 'min' => 24, 'max' => $max, 'step' => 1 ),
			) );
		}
	}
}

/**
 * Add postMessage support for site title and description for the Theme Customizer.
 *
 * @param WP_Customize_Manager $wp_customize Theme Customizer object.
 */
function kilka_customize_register( $wp_customize ) {
	$wp_customize->get_setting( 'blogname' )->transport         = 'postMessage';
	$wp_customize->get_setting( 'blogdescription' )->transport  = 'postMessage';
	$wp_customize->get_setting( 'header_textcolor' )->transport = 'postMessage';

	if ( isset( $wp_customize->selective_refresh ) ) {
		$wp_customize->selective_refresh->add_partial(
			'blogname',
			array(
				'selector'        => '.site-title a',
				'render_callback' => 'kilka_customize_partial_blogname',
			)
		);
		$wp_customize->selective_refresh->add_partial(
			'blogdescription',
			array(
				'selector'        => '.site-description',
				'render_callback' => 'kilka_customize_partial_blogdescription',
			)
		);
	}

	// Group theme-specific controls under one top-level Customizer item.
	$wp_customize->add_panel( 'kilka_theme_options_panel', array(
		'title'       => __( 'Kilka Theme Options', 'kilka' ),
		'description' => __( 'Customize site appearance, post listings, the footer, and Second Blog content.', 'kilka' ),
		'priority'    => 130,
	) );

	kilka_customize_section_logos( $wp_customize );

	$wp_customize->add_section( 'kilka_sidebar_section', array(
		'title'       => __( 'Main Blog Layout', 'kilka' ),
		'description' => __( 'The Main Blog sidebar is hidden by default. Enable it here, then add widgets under Appearance → Widgets.', 'kilka' ),
		'panel'       => 'kilka_theme_options_panel',
		'priority'    => 25,
	) );

	$wp_customize->add_setting( 'kilka_show_main_blog_sidebar', array(
		'default'           => false,
		'sanitize_callback' => 'rest_sanitize_boolean',
	) );
	$wp_customize->add_control( 'kilka_show_main_blog_sidebar', array(
		'label'   => __( 'Show Main Blog Sidebar', 'kilka' ),
		'section' => 'kilka_sidebar_section',
		'type'    => 'checkbox',
	) );

	$wp_customize->add_section( 'kilka_comments_section', array(
		'title'    => __( 'Comments', 'kilka' ),
		'panel'    => 'kilka_theme_options_panel',
		'priority' => 30,
	) );

	$wp_customize->add_setting( 'kilka_show_comment_avatars', array(
		'default'           => false,
		'sanitize_callback' => 'rest_sanitize_boolean',
	) );
	$wp_customize->add_control( 'kilka_show_comment_avatars', array(
		'label'       => __( 'Show avatars in comments', 'kilka' ),
		'description' => __( 'Avatars must also be enabled in Settings → Discussion. By default, WordPress loads them from Gravatar, which receives visitors’ IP addresses.', 'kilka' ),
		'section'     => 'kilka_comments_section',
		'type'        => 'checkbox',
	) );

	$wp_customize->add_section( 'kilka_announcement_section', array(
		'title'       => __( 'Announcement', 'kilka' ),
		'panel'       => 'kilka_theme_options_panel',
		'priority'    => 35,
		'description' => __( 'Show a short announcement at the top of the main blog. Both dates include the full day in the site’s time zone. Leave both blank for no time limit. If the end date comes first, the announcement stays hidden.', 'kilka' ),
	) );

	$announcement_fields = array(
		'enabled' => array( __( 'Show announcement', 'kilka' ), 'checkbox', 'rest_sanitize_boolean', false ),
		'text'    => array( __( 'Announcement text', 'kilka' ), 'text', 'sanitize_text_field', '' ),
		'url'     => array( __( 'Announcement URL', 'kilka' ), 'url', 'esc_url_raw', '' ),
		'from'    => array( __( 'Show from', 'kilka' ), 'date', 'kilka_sanitize_announcement_date', '' ),
		'until'   => array( __( 'Show until', 'kilka' ), 'date', 'kilka_sanitize_announcement_date', '' ),
	);
	foreach ( $announcement_fields as $name => $field ) {
		$setting_id = 'kilka_announcement_' . $name;
		$wp_customize->add_setting( $setting_id, array(
			'type'              => 'theme_mod',
			'default'           => $field[3],
			'sanitize_callback' => $field[2],
			'transport'         => 'refresh',
		) );
		$wp_customize->add_control( $setting_id, array(
			'label'   => $field[0],
			'section' => 'kilka_announcement_section',
			'type'    => $field[1],
		) );
	}

	$wp_customize->add_setting( 'kilka_announcement_font', array(
		'default' => 'system-ui',
		'sanitize_callback' => 'kilka_sanitize_announcement_font',
		'transport' => 'refresh',
	) );
	$wp_customize->add_control( 'kilka_announcement_font', array(
		'label' => __( 'Announcement font', 'kilka' ),
		'section' => 'kilka_announcement_section',
		'type' => 'select',
		'choices' => array( 'system-ui' => __( 'System UI (Default)', 'kilka' ), 'kelly-slab' => __( 'Kelly Slab', 'kilka' ) ),
	) );

	// The active scheme supplies the title color. Keep the visibility control.
	$wp_customize->remove_control( 'header_textcolor' );

	// Keep the optional homepage image with the theme appearance controls.
	$header_image_section = $wp_customize->get_section( 'header_image' );
	if ( $header_image_section ) {
		$header_image_section->title       = __( 'Homepage Header Image', 'kilka' );
		$header_image_section->description = __( 'Shown only at the top of the site homepage.', 'kilka' );
		$header_image_section->panel       = 'kilka_theme_options_panel';
		$header_image_section->priority    = 10;
	}

	// Combine the core background color and image controls into one section.
	$background_section       = $wp_customize->get_section( 'background_image' );
	$background_color_control = $wp_customize->get_control( 'background_color' );

	if ( $background_section && $background_color_control ) {
		$background_section->title            = __( 'General Background', 'kilka' );
		$background_section->description      = __( 'Used by the Main Blog and standard pages. Second Blog and Exhibitions use their own backgrounds.', 'kilka' );
		$background_section->panel            = 'kilka_theme_options_panel';
		$background_section->priority         = 20;
		$background_color_control->section     = 'background_image';
		$background_color_control->priority    = 5;
		$wp_customize->remove_section( 'colors' );
	}

	// Keep site-title typography with the related core identity controls.
	$wp_customize->add_setting( 'kilka_site_title_font', array(
		'default'           => 'system-ui',
		'sanitize_callback' => 'kilka_sanitize_site_title_font',
	) );
	$wp_customize->add_control( 'kilka_site_title_font', array(
		'label'    => __( 'Site Title Font Family', 'kilka' ),
		'section'  => 'title_tagline',
		'priority' => 50,
		'type'     => 'select',
		'choices'  => kilka_get_site_title_font_choices(),
	) );

	$wp_customize->add_setting( 'kilka_site_title_size', array(
		'default'           => 14,
		'sanitize_callback' => 'absint',
	) );
	$wp_customize->add_control( 'kilka_site_title_size', array(
		'label'       => __( 'Site Title Font Size (px)', 'kilka' ),
		'description' => __( 'This is the maximum size. Kilka reduces large titles on narrower screens.', 'kilka' ),
		'section'     => 'title_tagline',
		'priority'    => 55,
		'type'        => 'number',
		'input_attrs' => array(
			'min'  => 14,
			'max'  => 100,
			'step' => 1,
		),
	) );

	// Add Footer Settings Section
	$wp_customize->add_section( 'kilka_footer_section', array(
		'title'    => __( 'Footer', 'kilka' ),
		'panel'    => 'kilka_theme_options_panel',
		'priority' => 40,
	) );

	// Add Footer Copyright Owner Setting
	$wp_customize->add_setting( 'kilka_footer_copyright_owner', array(
		'default'           => get_bloginfo( 'name' ),
		'sanitize_callback' => 'sanitize_text_field',
	) );
	$wp_customize->add_control( 'kilka_footer_copyright_owner', array(
		'label'       => __( 'Copyright holder', 'kilka' ),
		'description' => __( 'Leave blank to hide the copyright line.', 'kilka' ),
		'section'     => 'kilka_footer_section',
		'type'        => 'text',
	) );

	// Add Footer Link Text Setting
	$wp_customize->add_setting( 'kilka_footer_link_text', array(
		'default'           => '',
		'sanitize_callback' => 'sanitize_text_field',
	) );
	$wp_customize->add_control( 'kilka_footer_link_text', array(
		'label'    => __( 'First Link Text', 'kilka' ),
		'section'  => 'kilka_footer_section',
		'type'     => 'text',
	) );

	// Add Footer Link URL Setting
	$wp_customize->add_setting( 'kilka_footer_link_url', array(
		'default'           => '',
		'sanitize_callback' => 'esc_url_raw',
	) );
	$wp_customize->add_control( 'kilka_footer_link_url', array(
		'label'    => __( 'First Link URL', 'kilka' ),
		'section'  => 'kilka_footer_section',
		'type'     => 'url',
	) );

	// Add Footer Link Text 2 Setting
	$wp_customize->add_setting( 'kilka_footer_link_text_2', array(
		'default'           => '',
		'sanitize_callback' => 'sanitize_text_field',
	) );
	$wp_customize->add_control( 'kilka_footer_link_text_2', array(
		'label'    => __( 'Second Link Text', 'kilka' ),
		'section'  => 'kilka_footer_section',
		'type'     => 'text',
	) );

	// Add Footer Link URL 2 Setting
	$wp_customize->add_setting( 'kilka_footer_link_url_2', array(
		'default'           => '',
		'sanitize_callback' => 'esc_url_raw',
	) );
	$wp_customize->add_control( 'kilka_footer_link_url_2', array(
		'label'    => __( 'Second Link URL', 'kilka' ),
		'section'  => 'kilka_footer_section',
		'type'     => 'url',
	) );

	// Add Post Listings Section
	$wp_customize->add_section( 'kilka_button_section', array(
		'title'       => __( 'Post Listings', 'kilka' ),
		'description' => __( 'Customize the Continue Reading link. Colors apply to the Main Blog.', 'kilka' ),
		'panel'       => 'kilka_theme_options_panel',
		'priority'    => 30,
	) );

	// Continue Reading Text
	$wp_customize->add_setting( 'kilka_continue_reading_text', array(
		'default'           => __( 'Continue Reading', 'kilka' ),
		'sanitize_callback' => 'sanitize_text_field',
	) );
	$wp_customize->add_control( 'kilka_continue_reading_text', array(
		'label'    => __( 'Link Text', 'kilka' ),
		'section'  => 'kilka_button_section',
		'type'     => 'text',
	) );

	// Continue Reading Format
	$wp_customize->add_setting( 'kilka_continue_reading_format', array(
		'default'           => 'arrow',
		'sanitize_callback' => 'kilka_sanitize_continue_reading_format',
	) );
	$wp_customize->add_control( 'kilka_continue_reading_format', array(
		'label'    => __( 'Format', 'kilka' ),
		'section'  => 'kilka_button_section',
		'type'     => 'select',
		'choices'  => array(
			'text'       => __( 'Text Only', 'kilka' ),
			'arrow'      => __( 'Arrow Only (→)', 'kilka' ),
			'text_arrow' => __( 'Text + Arrow (→)', 'kilka' ),
		),
	) );

	// Reuse the saved color for light mode, including on existing sites.
	$reading_colors = array(
		'kilka_continue_reading_color'      => array( __( 'Light scheme color', 'kilka' ), '#000000' ),
		'kilka_continue_reading_color_dark' => array( __( 'Dark scheme color', 'kilka' ), '#b8bac1' ),
	);
	foreach ( $reading_colors as $key => $color ) {
		$wp_customize->add_setting( $key, array(
			'default'           => $color[1],
			'sanitize_callback' => 'sanitize_hex_color',
		) );
		$wp_customize->add_control( new WP_Customize_Color_Control( $wp_customize, $key, array(
			'label'   => $color[0],
			'section' => 'kilka_button_section',
		) ) );
	}

	// Continue Reading Font Weight
	$wp_customize->add_setting( 'kilka_continue_reading_weight', array(
		'default'           => '400',
		'sanitize_callback' => 'kilka_sanitize_continue_reading_weight',
	) );
	$wp_customize->add_control( 'kilka_continue_reading_weight', array(
		'label'    => __( 'Font Weight', 'kilka' ),
		'section'  => 'kilka_button_section',
		'type'     => 'select',
		'choices'  => array(
			'300' => __( 'Light (300)', 'kilka' ),
			'400' => __( 'Normal (400)', 'kilka' ),
			'500' => __( 'Medium (500)', 'kilka' ),
			'600' => __( 'Semi-Bold (600)', 'kilka' ),
			'700' => __( 'Bold (700)', 'kilka' ),
			'800' => __( 'Extra-Bold (800)', 'kilka' ),
		),
	) );

	if ( function_exists( 'kilka_get_world_note_slug' ) ) {
		// Add Second Blog Intro Section only when the companion plugin is active.
		$wp_customize->add_section(
			'kilka_second_blog_intro_section',
			array(
				'title'       => __( 'Second Blog', 'kilka' ),
				'panel'       => 'kilka_theme_options_panel',
				'priority'    => 50,
				'description' => __( 'The heading and description appear above the list of Second Blog posts. The notice also appears on individual posts. The source note follows the list.', 'kilka' ),
			)
		);

		// Second Blog Heading
		$wp_customize->add_setting(
			'kilka_second_blog_heading',
			array(
				'default'           => '',
				'sanitize_callback' => 'sanitize_text_field',
			)
		);
		$wp_customize->add_control(
			'kilka_second_blog_heading',
			array(
				'label'   => __( 'Second Blog Heading', 'kilka' ),
				'section' => 'kilka_second_blog_intro_section',
				'type'    => 'text',
			)
		);

		// Second Blog Description
		$wp_customize->add_setting(
			'kilka_second_blog_description',
			array(
				'default'           => '',
				'sanitize_callback' => 'sanitize_textarea_field',
			)
		);
		$wp_customize->add_control(
			'kilka_second_blog_description',
			array(
				'label'   => __( 'Second Blog Description', 'kilka' ),
				'section' => 'kilka_second_blog_intro_section',
				'type'    => 'textarea',
			)
		);

		// Second Blog Disclosure
		$wp_customize->add_setting(
			'kilka_second_blog_disclosure',
			array(
				'default'           => '',
				'sanitize_callback' => 'sanitize_text_field',
			)
		);
		$wp_customize->add_control(
			'kilka_second_blog_disclosure',
			array(
				'label'       => __( 'Second Blog Disclosure', 'kilka' ),
				'description' => __( 'Optional notice shown below the Second Blog description.', 'kilka' ),
				'section'     => 'kilka_second_blog_intro_section',
				'type'        => 'text',
			)
		);

		// Second Blog Source Note
		$wp_customize->add_setting(
			'kilka_second_blog_source_note',
			array(
				'default'           => '',
				'sanitize_callback' => 'sanitize_textarea_field',
			)
		);
		$wp_customize->add_control(
			'kilka_second_blog_source_note',
			array(
				'label'       => __( 'Second Blog Source Note', 'kilka' ),
				'description' => __( 'Optional footnote below the post list and search results in the Second Blog.', 'kilka' ),
				'section'     => 'kilka_second_blog_intro_section',
				'type'        => 'textarea',
			)
		);

		// Second Blog Source Title
		$wp_customize->add_setting(
			'kilka_second_blog_source_title',
			array(
				'default'           => '',
				'sanitize_callback' => 'sanitize_text_field',
			)
		);
		$wp_customize->add_control(
			'kilka_second_blog_source_title',
			array(
				'label'   => __( 'Second Blog Source Title', 'kilka' ),
				'section' => 'kilka_second_blog_intro_section',
				'type'    => 'text',
			)
		);

		// Second Blog Source URL
		$wp_customize->add_setting(
			'kilka_second_blog_source_url',
			array(
				'default'           => '',
				'sanitize_callback' => 'esc_url_raw',
			)
		);
		$wp_customize->add_control(
			'kilka_second_blog_source_url',
			array(
				'label'   => __( 'Second Blog Source URL', 'kilka' ),
				'section' => 'kilka_second_blog_intro_section',
				'type'    => 'url',
			)
		);
	}
}
add_action( 'customize_register', 'kilka_customize_register' );

/**
 * Render the site title for the selective refresh partial.
 *
 * @return void
 */
function kilka_customize_partial_blogname() {
	echo esc_html( get_bloginfo( 'name', 'display' ) );
}

/**
 * Render the site tagline for the selective refresh partial.
 *
 * @return void
 */
function kilka_customize_partial_blogdescription() {
	echo esc_html( get_bloginfo( 'description', 'display' ) );
}

/**
 * Binds JS handlers to make Theme Customizer preview reload changes asynchronously.
 */
function kilka_customize_preview_js() {
	wp_enqueue_script( 'kilka-customizer', get_template_directory_uri() . '/assets/js/customizer.js', array( 'customize-preview' ), filemtime( get_template_directory() . '/assets/js/customizer.js' ), true );
}
add_action( 'customize_preview_init', 'kilka_customize_preview_js' );

/**
 * Open the relevant preview as each section expands.
 *
 * @return void
 */
function kilka_customize_controls_js() {
	$second_blog_url = '';

	if ( post_type_exists( 'world_note' ) ) {
		$second_blog_url = get_post_type_archive_link( 'world_note' );
	}

	if ( ! $second_blog_url && function_exists( 'kilka_get_world_note_slug' ) ) {
		$second_blog_url = home_url( '/' . trim( (string) kilka_get_world_note_slug(), '/' ) . '/' );
	}

	// Keep the size controls close to both media previews.
	wp_add_inline_style(
		'customize-controls',
		'#sub-accordion-section-kilka_blog_logo_section .customize-control-media img,
		 #sub-accordion-section-kilka_archive_logo_section .customize-control-media img {
			max-height: 90px;
			width: auto;
			object-fit: contain;
		}'
	);
	wp_enqueue_script(
		'kilka-customizer-controls',
		get_template_directory_uri() . '/assets/js/customizer-controls.js',
		array( 'customize-controls' ),
		filemtime( get_template_directory() . '/assets/js/customizer-controls.js' ),
		true
	);

	wp_localize_script(
		'kilka-customizer-controls',
		'kilkaCustomizerControls',
		array(
			'kilka_second_blog_intro_section' => esc_url_raw( (string) $second_blog_url ),
			'kilka_blog_logo_section'         => get_post_type_archive_link( 'post' ),
			'kilka_archive_logo_section'      => function_exists( 'Kilka\Archive\archive_url' ) ? \Kilka\Archive\archive_url() : '',
		)
	);
}
add_action( 'customize_controls_enqueue_scripts', 'kilka_customize_controls_js' );
