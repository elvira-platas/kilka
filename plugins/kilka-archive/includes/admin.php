<?php
namespace Kilka\Archive;
defined( 'ABSPATH' ) || exit;

add_action( 'admin_menu', static function () {
	$name = __( 'Archive', 'kilka-archive' );
	$hook = add_menu_page( $name, $name, 'manage_options', INDEX, __NAMESPACE__ . '\\admin_screen', 'dashicons-archive', 28 );
	add_action( 'load-' . $hook, static function () {
		wp_enqueue_media();
		wp_enqueue_style( INDEX, asset( 'admin.css' ), array(), version( 'admin.css' ) );
		wp_enqueue_script( INDEX, asset( 'admin.js' ), array( 'media-editor' ), version( 'admin.js' ), true );
		wp_enqueue_script( 'kilka-capture', asset( 'capture.js' ), array( INDEX ), version( 'capture.js' ), true );
		wp_localize_script( 'kilka-capture', 'kilkaCapture', array(
			'busy' => __( 'Preparing the scroll. Keep this tab open.', 'kilka-archive' ),
			'failure' => __( 'Capture failed. Check the exhibition and its images, or choose a prepared scroll.', 'kilka-archive' ),
			'size' => __( 'The scroll is too large. Choose a reduced file.', 'kilka-archive' ),
			'ready' => __( 'Added to Media. Preview and save the draft.', 'kilka-archive' ),
			'limit' => wp_max_upload_size(),
		) );
	} );
} );

function row_link( $links, $post ) {
	$id = $post->ID;
	if ( allowed( $id ) && ( SHOW === $post->post_type || data( $id ) || data( $id, WORKING ) ) ) {
		$links['kilka_archive'] = '<a href="' . esc_url( editor_url( 'edit', $id ) ) . '">' . esc_html( __( 'Archive settings', 'kilka-archive' ) ) . '</a>';
	}
	return $links;
}
add_filter( 'post_row_actions', __NAMESPACE__ . '\\row_link', 10, 2 );
add_filter( 'page_row_actions', __NAMESPACE__ . '\\row_link', 10, 2 );

function start_form( $id = 0 ) {
	echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="kilka_archive"><input type="hidden" name="item" value="' . (int) $id . '">';
	wp_nonce_field( 'kilka_archive_' . $id );
}

function button( $mode, $label, $primary = false, $confirm = '' ) {
	?>
	<button type="submit" name="mode" value="<?php echo esc_attr( $mode ); ?>" class="button <?php echo $primary ? 'button-primary' : ''; ?>"
		data-confirm="<?php echo esc_attr( $confirm ); ?>" <?php if ( in_array( $mode, array( 'preview', 'overview' ), true ) ) { echo 'formtarget="_blank"'; } ?>><?php echo esc_html( $label ); ?></button>
	<?php
}

function input( $key, $label, $value = '', $type = 'text', $placeholder = '' ) {
	?>
	<label class="ka-field"><span><?php echo esc_html( $label ); ?></span>
	<?php if ( 'textarea' === $type ) : ?>
		<textarea name="<?php echo esc_attr( $key ); ?>" rows="4"><?php echo esc_textarea( $value ); ?></textarea>
	<?php else : ?>
		<input type="<?php echo esc_attr( $type ); ?>" name="<?php echo esc_attr( $key ); ?>" value="<?php echo esc_attr( $value ); ?>" placeholder="<?php echo esc_attr( $placeholder ); ?>">
	<?php endif; ?></label>
	<?php
}

function check_box( $key, $label, $value ) {
	echo '<label class="ka-check"><input type="checkbox" name="' . esc_attr( $key ) . '" value="1" ' . checked( $value, 1, false ) . '> ' . esc_html( $label ) . '</label>';
}

function choices( $key, $label, $options, $value = 0 ) {
	echo '<label class="ka-field"><span>' . esc_html( $label ) . '</span><select name="' . esc_attr( $key ) . '">';
	foreach ( $options as $id => $name ) {
		echo '<option value="' . esc_attr( $id ) . '" ' . selected( $value, $id, false ) . '>' . esc_html( $name ) . '</option>';
	}
	echo '</select></label>';
}

function media_box( $key, $label, $item ) {
	$id = $item[ $key ] ?? 0;
	$file = 'file' === $key;
	$url = $file ? download( $id ) : image( $id, 'cover' === $key ? 'medium' : 'full' );
	?>
	<div class="ka-media" data-type="<?php echo esc_attr( $key ); ?>">
		<strong><?php echo esc_html( $label ); ?></strong>
		<input type="hidden" name="<?php echo esc_attr( $key ); ?>" value="<?php echo (int) $id; ?>">
		<a target="_blank" rel="noopener" <?php if ( $url ) { echo 'href="' . esc_url( $url ) . '"'; } else { echo 'hidden'; } ?>>
			<?php if ( $file ) { echo esc_html( wp_basename( $url ) ); } else { ?>
				<img alt="<?php echo esc_attr( $label ); ?>" <?php if ( $url ) { echo 'src="' . esc_url( $url ) . '"'; } ?>>
			<?php } ?>
		</a>
		<div class="ka-row">
			<button type="button" class="button" data-pick><?php echo esc_html( __( 'Media Library', 'kilka-archive' ) ); ?></button>
			<button type="button" class="button-link-delete" data-clear <?php disabled( ! $id ); ?>><?php echo esc_html( __( 'Remove', 'kilka-archive' ) ); ?></button>
		</div>
	</div>
	<?php
}

function public_pages( $type, $readers = false ) {
	$options = array( 0 => '—' );
	foreach ( get_posts( array( 'post_type' => $type, 'numberposts' => -1, 'has_password' => false, 'orderby' => 'title', 'order' => 'ASC' ) ) as $post ) {
		$selectable = 'page' === $type && ! $readers
			? can_use_archive_page( $post->ID )
			: reader( $post->ID ) === $readers && ! get_post_meta( $post->ID, '_kilka_archive_collection', true );
		if ( $selectable ) {
			$options[ $post->ID ] = get_the_title( $post ) . ' · ' . $post->post_name;
		}
	}
	return $options;
}

function preferences() {
	$s = settings();
	start_form();
	?>
	<div class="ka-panel">
		<h2><?php echo esc_html( __( 'Page and navigation', 'kilka-archive' ) ); ?></h2>
		<?php
		choices( 'page_id', __( 'Archive page', 'kilka-archive' ), public_pages( 'page' ), $s['page'] );
		if ( ! archive_url() ) {
			check_box( 'create', __( 'Create and publish /archive/ if no page is selected', 'kilka-archive' ), 0 );
		}
		choices( 'live', __( 'Current exhibition', 'kilka-archive' ), public_pages( SHOW ), $s['live'] );
		if ( function_exists( 'kilka_exhibitions_get_rewrite_slug' ) && get_option( 'permalink_structure' ) ) {
			$url = home_url( user_trailingslashit( '/' . kilka_exhibitions_get_rewrite_slug() ) );
			printf(
				'<p class="description ka-exhibitions-url">' .
				/* translators: %s is the shared URL for exhibitions. */
				esc_html__( 'Use %s for the Exhibitions menu link. Between shows it opens the archive.', 'kilka-archive' ) .
				'</p>',
				'<code>' . esc_html( $url ) . '</code>'
			);
		}
		check_box( 'after', __( 'Link to past exhibitions at the end of an open exhibition', 'kilka-archive' ), $s['after'] );
		check_box( 'books_first', __( 'Show editions first', 'kilka-archive' ), $s['books_first'] );
		?>
	</div>
	<div class="ka-panel">
		<h2><?php echo esc_html( __( 'Headings and links', 'kilka-archive' ) ); ?></h2>
		<?php
		$saved = get_option( SETTINGS, array() );
		choices( 'language', __( 'Interface language', 'kilka-archive' ), array( '' => __( 'WordPress default', 'kilka-archive' ), 'ru' => 'Русский' ), $s['language'] );
		foreach ( array(
			'exhibitions' => __( 'Exhibition section', 'kilka-archive' ), 'issues' => __( 'Edition section', 'kilka-archive' ),
			'after_label' => __( 'Link after an exhibition', 'kilka-archive' ),
		) as $key => $label ) {
			input( $key, $label, $saved[ $key ] ?? '', 'text', $s[ $key ] );
		}
		?>
	</div>
	<div class="ka-panel">
		<h2><?php esc_html_e( 'Archive overview', 'kilka-archive' ); ?></h2>
		<p class="description"><?php esc_html_e( 'The archive overview shows up to three past exhibitions and two editions. If a section has more, you can show a hint beside its heading. Exhibitions and editions are counted separately.', 'kilka-archive' ); ?></p>
		<?php
		check_box( 'hint', __( 'Show hint', 'kilka-archive' ), $s['hint'] );
		choices( 'hint_format', __( 'Hint format', 'kilka-archive' ), array(
			'text_arrow' => __( 'Text and arrow', 'kilka-archive' ),
			'arrow'      => __( 'Arrow only', 'kilka-archive' ),
			'text'       => __( 'Text only', 'kilka-archive' ),
		), $s['hint_format'] );
		?>
		<div data-hint-text>
			<?php
			check_box( 'hint_count', __( 'Show exhibition and edition counts', 'kilka-archive' ), $s['hint_count'] );
			input( 'hint_text', __( 'Custom hint text (optional)', 'kilka-archive' ), $s['hint_text'] );
			?>
		</div>
		<?php
		button( 'settings', __( 'Save settings', 'kilka-archive' ), true );
		?>
	</div></form>
	<?php
}

function add_forms() {
	?>
	<div class="ka-two">
		<div class="ka-panel">
			<?php start_form(); ?>
			<input type="hidden" name="kind" value="story">
			<?php
			choices( 'story', __( 'One story from Reader', 'kilka-archive' ), public_pages( 'page', true ) );
			button( 'add', __( 'Choose a story', 'kilka-archive' ) );
			?>
			</form>
		</div>
		<div class="ka-panel">
			<?php start_form(); ?>
			<input type="hidden" name="kind" value="book">
			<?php
			input( 'name', __( 'New collection title', 'kilka-archive' ) );
			button( 'add', __( 'Create collection', 'kilka-archive' ) );
			?>
			</form>
		</div>
	</div>
	<?php
}

function state( $id ) {
	$release = data( $id );
	if ( scheduled( $release ) ) {
		return __( 'Last day', 'kilka-archive' ) . ' · ' . date_string( $release['end'] );
	}
	if ( published( $id ) ) {
		return __( 'In archive', 'kilka-archive' );
	}
	if ( $release ) {
		return __( 'Check publication', 'kilka-archive' );
	}
	return visible( $id, SHOW ) ? __( 'Open', 'kilka-archive' ) : __( 'Draft', 'kilka-archive' );
}

function list_entries( $shows ) {
	$params = array( 'post_type' => $shows ? SHOW : 'page', 'post_status' => array( 'publish', 'draft', 'future', 'private' ), 'numberposts' => -1 );
	if ( ! $shows ) {
		$params['meta_query'] = array( 'relation' => 'OR', array( 'key' => RELEASE, 'compare' => 'EXISTS' ), array( 'key' => WORKING, 'compare' => 'EXISTS' ) );
		add_forms();
	}
	$records = get_posts( $params );
	$live = settings()['live'];
	usort( $records, static function ( $a, $b ) use ( $live ) {
		$first = static fn( $post ) => $live === $post->ID ? '9' : ( data( $post->ID )['end'] ?? '1' );
		return $first( $b ) <=> $first( $a );
	} );
	if ( $shows ) {
		echo '<p>' . esc_html( __( 'Prepare the scroll while the exhibition is open. Its address will stay the same.', 'kilka-archive' ) ) . '</p>';
	}
	if ( ! $records ) {
		echo '<p>' . esc_html( __( 'No entries yet.', 'kilka-archive' ) ) . '</p>';
	}
	foreach ( $records as $post ) {
		$id = $post->ID;
		$release = data( $id );
		$draft = data( $id, WORKING );
		$item = $release ?: $draft;
		$img = image( $item['cover'] ?? 0, 'thumbnail' );
		$label = $shows ? dates( $item ) : ( 'story' === kind( $id ) ? __( 'Story', 'kilka-archive' ) : __( 'Collection', 'kilka-archive' ) ) . ' · ' . dates( $item );
		?>
		<div class="ka-record">
			<div class="ka-thumb">
				<?php if ( $img ) { echo '<img src="' . esc_url( $img ) . '" alt="">'; } else { echo '<span class="dashicons dashicons-format-gallery"></span>'; } ?>
			</div>
			<div>
				<a class="ka-title" href="<?php echo esc_url( editor_url( 'edit', $id ) ); ?>"><?php echo esc_html( title( $id, $item ) ); ?></a>
				<div class="description"><?php echo esc_html( $label ); ?></div>
			</div>
			<div><strong><?php echo esc_html( state( $id ) ); ?></strong>
				<?php if ( $draft && ( $release || $shows ) ) { echo '<div class="description">' . esc_html( __( 'Has a draft', 'kilka-archive' ) ) . '</div>'; } ?>
			</div>
			<div class="ka-row">
				<a class="button" href="<?php echo esc_url( editor_url( 'edit', $id ) ); ?>"><?php echo esc_html( __( 'Edit', 'kilka-archive' ) ); ?></a>
				<?php if ( is_post_publicly_viewable( $post ) ) { ?>
					<a href="<?php echo esc_url( get_permalink( $id ) ); ?>" target="_blank" rel="noopener"><?php echo esc_html( __( 'View', 'kilka-archive' ) ); ?></a>
				<?php } ?>
			</div>
		</div>
		<?php
	}
	if ( $shows && post_type_exists( SHOW ) ) {
		echo '<p><a class="button" href="' . esc_url( admin_url( 'post-new.php?post_type=' . SHOW ) ) . '">' . esc_html( __( 'New exhibition', 'kilka-archive' ) ) . '</a></p>';
	}
}

function contents_editor( $item ) {
	$options = public_pages( 'page', true );
	$ids = $item['stories'] ?? array();
	echo '<h2>' . esc_html( __( 'Contents', 'kilka-archive' ) ) . '</h2><ol id="ka-contents">';
	foreach ( array_merge( $ids, array( 0 ) ) as $i => $story ) {
		if ( $i === count( $ids ) ) {
			echo '</ol><template id="ka-row">';
		}
		echo '<li><div class="ka-row">';
		choices( 'stories[]', __( 'Story', 'kilka-archive' ), $options + array( $story => __( 'Unavailable', 'kilka-archive' ) . ' № ' . $story ), $story );
		foreach ( array( 'up' => __( 'Up', 'kilka-archive' ), 'down' => __( 'Down', 'kilka-archive' ), 'remove' => __( 'Remove', 'kilka-archive' ) ) as $op => $label ) {
			echo '<button type="button" class="button-link" data-order="' . esc_attr( $op ) . '">' . esc_html( $label ) . '</button>';
		}
		echo '</div></li>';
	}
	echo '</template><button type="button" class="button" id="ka-add" disabled>' . esc_html( __( 'Add story', 'kilka-archive' ) ) . '</button>';
}

function capture_box( $id, $item ) {
	?>
	<div class="ka-panel">
		<h2><?php echo esc_html( __( 'Exhibition scroll', 'kilka-archive' ) ); ?></h2>
		<?php if ( visible( $id, SHOW ) && get_post_field( 'post_content', $id ) ) : ?>
			<p><?php echo esc_html( __( 'Capture the saved exhibition without site controls. The first image becomes the cover if none is selected.', 'kilka-archive' ) ); ?></p>
			<?php check_box( 'make_mobile', __( 'Also capture the phone layout', 'kilka-archive' ), 1 ); ?>
			<button type="button" class="button" id="ka-capture" disabled data-src="<?php echo esc_url( preview_link( $id, 'frame' ) ); ?>"
				data-revision="<?php echo esc_attr( fingerprint( $id ) ); ?>" data-nonce="<?php echo esc_attr( wp_create_nonce( 'ka_capture_' . $id ) ); ?>">
				<?php echo esc_html( __( 'Prepare scroll', 'kilka-archive' ) ); ?>
			</button>
			<p id="ka-progress" role="status"></p>
		<?php endif; ?>
		<p class="description"><?php echo esc_html( __( 'Or select an image up to 1200 px wide. One scroll works on all screens.', 'kilka-archive' ) ); ?></p>
		<div class="ka-two">
			<?php
			media_box( 'scroll', __( 'Main scroll', 'kilka-archive' ), $item );
			media_box( 'mobile', __( 'Phone', 'kilka-archive' ), $item );
			?>
		</div>
		<?php input( 'alt', __( 'Image description for screen readers', 'kilka-archive' ), $item['alt'] ); ?>
	</div>
	<?php
}

function edit_entry( $id ) {
	$type = kind( $id );
	if ( ! $type || ! allowed( $id ) ) {
		stop( __( 'This entry cannot be edited.', 'kilka-archive' ) );
	}
	$show = 'show' === $type;
	$release = data( $id );
	$draft = data( $id, WORKING );
	$item = wp_parse_args( $draft ?: $release, array(
		'title' => '', 'start' => $show ? get_the_date( 'Y-m-d', $id ) : '',
		'end' => $show ? '' : get_the_date( 'Y-m-d', $id ), 'note' => get_post_field( 'post_excerpt', $id ), 'alt' => '',
	) );
	$closed = published( $id );
	start_form( $id );
	?>
	<div class="ka-row ka-heading">
		<h2><?php echo esc_html( get_the_title( $id ) ); ?></h2>
		<span><?php echo esc_html( state( $id ) ); ?></span>
		<a href="<?php echo esc_url( get_edit_post_link( $id ) ); ?>"><?php echo esc_html( __( 'Original in WordPress', 'kilka-archive' ) ); ?></a>
	</div>
	<?php if ( $show && ! empty( $release['scheduled'] ) && ! $closed && ! ready_to_close( $id, $release ) ) : ?>
		<div class="notice notice-warning inline"><p><?php echo esc_html( __( 'Closure paused. Prepare the scroll again.', 'kilka-archive' ) ); ?></p></div>
	<?php endif; ?>
	<div class="ka-layout">
		<div>
			<div class="ka-panel">
				<h2><?php echo esc_html( __( 'Archive entry', 'kilka-archive' ) ); ?></h2>
				<?php input( 'title', __( 'Title in archive', 'kilka-archive' ), $item['title'], 'text', get_the_title( $id ) ); ?>
				<div class="ka-row">
					<?php
					if ( $show ) {
						input( 'start', __( 'First day', 'kilka-archive' ), $item['start'], 'date' );
					}
					input( 'end', $show ? __( 'Last day, inclusive', 'kilka-archive' ) : __( 'Publication date', 'kilka-archive' ), $item['end'], 'date' );
					?>
				</div>
				<?php if ( $show ) : ?>
					<?php input( 'note', __( 'Exhibition description', 'kilka-archive' ), $item['note'], 'textarea' ); ?>
					<fieldset class="ka-position" aria-describedby="ka-position-hint">
						<legend><?php esc_html_e( 'Text position', 'kilka-archive' ); ?></legend>
						<div class="ka-row">
							<?php $left = 'left' === ( $item['text_position'] ?? 'top' ); ?>
							<label><input type="radio" name="text_position" value="top" <?php checked( ! $left ); ?>> <?php esc_html_e( 'Above the scroll', 'kilka-archive' ); ?></label>
							<label><input type="radio" name="text_position" value="left" <?php checked( $left ); ?>> <?php esc_html_e( 'Left of the scroll', 'kilka-archive' ); ?></label>
						</div>
						<p id="ka-position-hint" class="description"><?php esc_html_e( 'On narrow screens the title, dates and description always appear above the scroll.', 'kilka-archive' ); ?></p>
					</fieldset>
				<?php elseif ( 'book' === $type ) : ?>
					<?php input( 'note', __( 'Short note', 'kilka-archive' ), $item['note'], 'textarea' ); ?>
				<?php endif; ?>
			</div>
			<?php if ( $show ) { capture_box( $id, $item ); } ?>
			<?php if ( 'book' === $type ) : ?>
				<div class="ka-panel"><?php contents_editor( $item ); ?></div>
			<?php endif; ?>
			<?php if ( ! $show ) : ?>
				<div class="ka-panel">
					<?php media_box( 'file', __( 'Download file (PDF or EPUB)', 'kilka-archive' ), $item ); ?>
					<p class="description"><?php echo esc_html( __( 'Leave empty to hide the download link.', 'kilka-archive' ) ); ?></p>
				</div>
			<?php endif; ?>
		</div>
		<div>
			<div class="ka-panel">
				<?php media_box( 'cover', __( 'Cover', 'kilka-archive' ), $item ); ?>
				<p class="description"><?php echo esc_html( $show ? __( 'Portrait on desktop, square on phones.', 'kilka-archive' ) : __( 'Landscape on desktop, square on phones.', 'kilka-archive' ) ); ?></p>
			</div>
			<div class="ka-panel ka-publish">
				<h2><?php echo esc_html( __( 'Publication', 'kilka-archive' ) ); ?></h2>
				<?php
				button( 'save', __( 'Save draft', 'kilka-archive' ) );
				button( 'preview', __( 'Save and preview', 'kilka-archive' ) );
				if ( archive_url() ) {
					button( 'overview', __( 'Save and preview in list', 'kilka-archive' ) );
				}
				if ( $show && ! $closed ) {
					echo '<p>' . esc_html( __( 'The archive replaces the exhibition after the last day in the site time zone.', 'kilka-archive' ) ) . ' ' . esc_html( wp_timezone_string() ) . '</p>';
					button( 'schedule', __( 'Schedule closing', 'kilka-archive' ), true );
					button( 'publish', __( 'Close now', 'kilka-archive' ), false, __( 'Replace the exhibition with the scroll now?', 'kilka-archive' ) );
				} else {
					button( 'publish', $release ? __( 'Update in archive', 'kilka-archive' ) : __( 'Publish in archive', 'kilka-archive' ), true );
				}
				if ( $draft && ( $release || 'book' !== $type ) ) {
					button( 'discard', __( 'Discard draft', 'kilka-archive' ), false, __( 'Discard unpublished changes?', 'kilka-archive' ) );
				}
				if ( $release && ( ! $show || get_post_field( 'post_content', $id ) ) ) {
					$label = $show ? ( $closed ? __( 'Reopen exhibition', 'kilka-archive' ) : __( 'Cancel closing', 'kilka-archive' ) ) : __( 'Remove from archive', 'kilka-archive' );
					$confirm = 'book' === $type ? __( 'Remove this collection from the archive and move it to drafts?', 'kilka-archive' ) : $label . '?';
					button( 'withdraw', $label, false, $confirm );
				}
				?>
			</div>
		</div>
	</div></form>
	<?php
}

function admin_screen() {
	$tab = sanitize_key( $_GET['tab'] ?? 'shows' );
	$id = absint( $_GET['item'] ?? 0 );
	$active = 'edit' === $tab ? ( SHOW === get_post_type( $id ) ? 'shows' : 'issues' ) : $tab;
	$links = array( 'shows' => __( 'Exhibitions', 'kilka-archive' ), 'issues' => __( 'Editions and stories', 'kilka-archive' ), 'settings' => __( 'Settings', 'kilka-archive' ) );
	$result = sanitize_key( $_GET['result'] ?? '' );
	$messages = array(
		'saved' => __( 'Saved.', 'kilka-archive' ), 'created' => __( 'Ready to edit.', 'kilka-archive' ),
		'published' => __( 'Published in the archive.', 'kilka-archive' ),
		'scheduled' => __( 'Closing scheduled.', 'kilka-archive' ),
		'story_withdrawn' => __( 'The story was removed from the archive. Its publication status is unchanged. A draft of the archive entry was kept.', 'kilka-archive' ),
		'collection_withdrawn' => __( 'The collection was removed from the archive and moved to drafts.', 'kilka-archive' ),
		'reopened' => __( 'The exhibition is open again. A draft of the archive entry was kept.', 'kilka-archive' ),
		'closing_canceled' => __( 'The scheduled closing was canceled. A draft of the archive entry was kept.', 'kilka-archive' ),
		'discarded' => __( 'Draft discarded.', 'kilka-archive' ),
		'error' => get_transient( 'ka_error_' . get_current_user_id() . '_' . $id ),
	);
	?>
	<div class="wrap ka-admin">
		<h1 class="wp-heading-inline"><?php echo esc_html( __( 'Archive', 'kilka-archive' ) ); ?></h1>
		<?php if ( archive_url() ) : ?>
			<a class="page-title-action" target="_blank" rel="noopener" href="<?php echo esc_url( archive_url() ); ?>"><?php echo esc_html( __( 'View archive', 'kilka-archive' ) ); ?></a>
		<?php endif; ?>
		<hr class="wp-header-end">
		<?php if ( ! empty( $messages[ $result ] ) ) : ?>
			<div class="notice <?php echo 'error' === $result ? 'notice-error' : 'notice-success'; ?> inline"><p><?php echo esc_html( $messages[ $result ] ); ?></p></div>
		<?php endif; ?>
		<nav class="nav-tab-wrapper">
			<?php foreach ( $links as $key => $name ) : ?>
				<a class="nav-tab <?php echo $key === $active ? 'nav-tab-active' : ''; ?>" href="<?php echo esc_url( editor_url( $key ) ); ?>"><?php echo esc_html( $name ); ?></a>
			<?php endforeach; ?>
		</nav>
		<?php
		if ( ! archive_url() && 'settings' !== $tab ) {
			echo '<p><a href="' . esc_url( editor_url( 'settings' ) ) . '">' . esc_html( __( 'Set up an archive page first.', 'kilka-archive' ) ) . '</a></p>';
		}
		if ( 'settings' === $tab ) {
			preferences();
		} elseif ( 'edit' === $tab ) {
			edit_entry( $id );
		} else {
			list_entries( 'issues' !== $tab );
		}
		?>
	</div>
	<?php
}
