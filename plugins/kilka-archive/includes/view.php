<?php
namespace Kilka\Archive;
defined( 'ABSPATH' ) || exit;

function file_link( $item ) {
	$file = $item['file'] ?? 0;
	$url  = download( $file );
	if ( $url ) {
		$format = 'application/pdf' === get_post_mime_type( $file ) ? 'PDF' : 'EPUB';
		/* translators: %s is the file format, PDF or EPUB. */
		$label = sprintf( __( 'Download %s', 'kilka-archive' ), $format );
		echo '<a class="ka-file" lang="' . esc_attr( interface_language() ) . '" download href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a>';
	}
}

function back( $show ) {
	$key = $show ? 'exhibitions' : 'issues';
	$href = section_return_url( $key );
	if ( $href ) {
		echo '<a class="ka-back" lang="' . esc_attr( interface_language() ) . '" href="' . esc_url( $href ) . '">' . arrow( true ) . esc_html( settings()[ $key ] ) . '</a>';
	}
}

function print_cover( $item ) {
	$img = image( $item['cover'], 'medium_large' );
	if ( $img ) {
		echo '<img src="' . esc_url( $img ) . '" alt="" loading="lazy" decoding="async">';
	}
}

function entry( $id, $item, $preview, $section ) {
	$single = 'story' === $item['kind'];
	$link = $single ? add_query_arg( 'via', 'archive', get_permalink( $id ) ) : ( $preview ? preview_link( $id ) : get_permalink( $id ) );
	?>
	<li id="ka-item-<?php echo (int) $id; ?>">
		<a class="ka-entry" href="<?php echo esc_url( section_url( $section, $link ) ); ?>">
			<span class="ka-print"><?php print_cover( $item ); ?></span>
			<span class="ka-label">
				<span class="ka-name"><?php echo esc_html( title( $id, $item ) ); ?></span>
				<span class="ka-date"><?php echo esc_html( dates( $item ) ); ?></span>
				<?php if ( 'show' !== $item['kind'] ) : ?>
					<span class="ka-format" lang="<?php echo esc_attr( interface_language() ); ?>"><?php echo esc_html( $single ? __( 'Story', 'kilka-archive' ) : __( 'Collection', 'kilka-archive' ) ); ?></span>
				<?php endif; ?>
			</span>
		</a>
		<?php if ( $single ) { file_link( $item ); } ?>
	</li>
	<?php
}

function section_heading( $key, $settings, $show_hint, $count ) {
	$format = $settings['hint_format'];
	?>
	<h2>
		<a lang="<?php echo esc_attr( interface_language() ); ?>" id="<?php echo esc_attr( SECTION_ANCHORS[ $key ] ); ?>" href="<?php echo esc_url( section_url( $key ) ); ?>"<?php if ( $show_hint ) { echo ' class="ka-with-hint"'; } ?>>
			<span><?php echo esc_html( $settings[ $key ] ); ?></span>
			<?php if ( $show_hint ) : ?>
				<span class="ka-rule" aria-hidden="true"></span>
				<span class="ka-hint">
					<?php
					if ( 'arrow' !== $format ) {
						$text = $settings['hint_text'];
						if ( $settings['hint_count'] ) {
							$count_label = number_format_i18n( $count );
							/* translators: %s is the total number of entries in the section. */
							$text = '' === $text ? sprintf( __( 'All %s', 'kilka-archive' ), $count_label ) : $text . "\u{00a0}" . $count_label;
						} elseif ( '' === $text ) {
							$text = __( 'View all', 'kilka-archive' );
						}
						echo '<span>' . esc_html( $text ) . '</span>';
					}
					if ( 'text' !== $format ) {
						echo arrow();
					}
					?>
				</span>
			<?php endif; ?>
		</a>
	</h2>
	<?php
}

function overview( $entry_id, $section, $introduction ) {
	$limits = array( 'exhibitions' => 3, 'issues' => 2 );
	$s = settings();
	$sections = catalogue( $entry_id );
	// An older draft still needs a visible list preview in its full section.
	if ( $entry_id ) {
		foreach ( $sections as $key => $rows ) {
			$position = array_search( $entry_id, array_keys( $rows ), true );
			if ( false !== $position && $position >= $limits[ $key ] ) {
				$section = $key;
			}
		}
	}
	if ( $section ) {
		$sections = array( $section => $sections[ $section ] );
	} else {
		$sections = array_filter( $sections );
	}
	?>
	<?php if ( $section ) : ?>
		<a class="ka-back" href="<?php echo esc_url( archive_url( SECTION_ANCHORS[ $section ] ) ); ?>"><?php echo arrow( true ); ?><?php the_title(); ?></a>
	<?php else : ?>
		<?php do_action( 'kilka_archive_before_heading' ); ?>
		<h1 class="screen-reader-text"><?php the_title(); ?></h1>
		<?php if ( get_post_field( 'post_content', get_the_ID() ) ) : ?>
			<div class="ka-note"><?php
				if ( null === $introduction ) {
					the_content();
				} else {
					// The Post Content block has already rendered the introduction.
					echo $introduction;
				}
			?></div>
		<?php endif; ?>
	<?php endif; ?>
	<?php if ( ! $sections ) : ?>
		<p class="ka-note" lang="<?php echo esc_attr( interface_language() ); ?>"><?php echo esc_html( __( 'No entries yet.', 'kilka-archive' ) ); ?></p>
	<?php endif; ?>
	<?php foreach ( $sections as $key => $entries ) : ?>
		<?php $anchor = SECTION_ANCHORS[ $key ]; ?>
		<section aria-labelledby="<?php echo esc_attr( $anchor ); ?>">
			<?php if ( $section ) : ?>
				<h1 class="ka-section-title" lang="<?php echo esc_attr( interface_language() ); ?>" id="<?php echo esc_attr( $anchor ); ?>"><?php echo esc_html( $s[ $key ] ); ?></h1>
			<?php else : ?>
				<?php
				$count = count( $entries );
				$entries = array_slice( $entries, 0, $limits[ $key ], true );
				section_heading( $key, $s, $s['hint'] && $count > $limits[ $key ], $count );
				?>
			<?php endif; ?>
			<?php if ( $entries ) : ?>
				<ul class="ka-works ka-<?php echo esc_attr( $key ); ?>">
					<?php foreach ( $entries as $id => $item ) { entry( $id, $item, $id === $entry_id, $section ); } ?>
				</ul>
			<?php else : ?>
				<p class="ka-note" lang="<?php echo esc_attr( interface_language() ); ?>"><?php echo esc_html( __( 'No entries yet.', 'kilka-archive' ) ); ?></p>
			<?php endif; ?>
		</section>
	<?php endforeach;
}

function detail( $id, $item ) {
	$show = 'show' === $item['kind'];
	$src = $show ? image( $item['scroll'] ) : '';
	$layout = $show ? 'ka-memory' : 'ka-book';
	if ( $src && 'left' === ( $item['text_position'] ?? 'top' ) ) {
		$layout .= ' ka-memory--left';
	}
	?>
	<article class="<?php echo esc_attr( $layout ); ?>">
		<div class="ka-intro">
			<?php back( $show ); ?>
			<h1><?php echo esc_html( title( $id, $item ) ); ?></h1>
			<p class="ka-date"><?php echo esc_html( dates( $item ) ); ?></p>
			<?php if ( ! empty( $item['note'] ) ) : ?>
				<div class="ka-note"><?php echo wpautop( esc_html( $item['note'] ) ); ?></div>
			<?php endif; ?>
		</div>
		<?php if ( $show ) : ?>
			<?php if ( $src ) : ?>
				<?php $mobile = image( $item['mobile'] ); ?>
				<figure class="ka-scroll">
					<picture>
						<?php if ( $mobile ) : ?>
							<source media="(max-width: 767px)" srcset="<?php echo esc_url( $mobile ); ?>">
						<?php endif; ?>
						<img src="<?php echo esc_url( $src ); ?>" alt="<?php echo esc_attr( $item['alt'] ?: title( $id, $item ) ); ?>">
					</picture>
				</figure>
			<?php endif; ?>
		<?php else : ?>
			<div class="ka-volume">
				<div class="ka-book-cover"><?php print_cover( $item ); ?></div>
				<div>
					<h2><span id="contents" lang="<?php echo esc_attr( interface_language() ); ?>" tabindex="-1"><?php echo esc_html( __( 'Contents', 'kilka-archive' ) ); ?></span></h2>
					<ol>
						<?php foreach ( contents( $item ) as $story ) : ?>
							<?php
							$link = get_permalink( $story );
							if ( wp_get_post_parent_id( $story ) !== $id ) {
								$link = add_query_arg( 'ka_issue', $id, $link );
							}
							if ( 'issues' === requested_section() ) {
								$link = section_url( 'issues', $link );
							}
							?>
							<li><a href="<?php echo esc_url( $link ); ?>"><?php echo esc_html( get_the_title( $story ) ); ?><?php echo arrow(); ?></a></li>
						<?php endforeach; ?>
					</ol>
					<?php file_link( $item ); ?>
				</div>
			</div>
		<?php endif; ?>
		<div class="ka-end"><?php back( $show ); ?></div>
	</article>
	<?php
}

function render_view( $view, $introduction = null ) {
	if ( $view['preview'] ) :
		?>
		<p class="ka-preview" lang="<?php echo esc_attr( interface_language() ); ?>"><?php echo esc_html( __( 'Private preview', 'kilka-archive' ) ); ?> · <a href="<?php echo esc_url( editor_url( 'edit', $view['entry_id'] ?: $view['id'] ) ); ?>"><?php echo esc_html( __( 'Edit', 'kilka-archive' ) ); ?></a></p>
		<?php
	endif;
	if ( $view['index'] ) {
		overview( $view['entry_id'], $view['section'], $introduction );
	} else {
		detail( $view['id'], $view['item'] );
	}
}

$view = get_query_var( 'kilka_archive_view' );
if ( wp_is_block_theme() ) {
	// A template may also list posts in the sidebar, footer or a related query.
	$primary = static function ( $block ) use ( $view ) {
		return ! isset( $block->context['queryId'] ) && ( $block->context['postId'] ?? 0 ) === $view['id'];
	};
	// The archive supplies its own heading, which may differ from the original title.
	add_filter( 'render_block_core/post-title', static function ( $html, $parsed, $block ) use ( $primary ) {
		return $primary( $block ) ? '' : $html;
	}, 10, 3 );
	add_filter( 'render_block_core/post-content', static function ( $html, $parsed, $block ) use ( $primary, $view ) {
		if ( ! $primary( $block ) ) {
			return $html;
		}
		ob_start();
		render_view( $view, $html );
		return '<div class="ka-main">' . ob_get_clean() . '</div>';
	}, 10, 3 );
	return;
}

// Kilka leaves the main landmark to the template. Other classic headers may
// already open it and provide their own skip-link target.
$kilka = 'kilka' === get_template();
get_header();
echo $kilka ? '<main id="content" tabindex="-1" class="ka-main">' : '<div class="ka-main">';
while ( have_posts() ) {
	the_post();
	render_view( $view );
}
echo $kilka ? '</main>' : '</div>';
get_footer();
