<?php
namespace Kilka\Archive;
defined( 'ABSPATH' ) || exit;

function file_link( $item ) {
	$file = $item['file'] ?? 0;
	$url  = download( $file );
	if ( $url ) {
		$format = 'application/pdf' === get_post_mime_type( $file ) ? 'PDF' : 'EPUB';
		echo '<a class="ka-file" download href="' . esc_url( $url ) . '">' . esc_html( __( 'Download', 'kilka-archive' ) . ' ' . $format ) . '</a>';
	}
}

function back( $show ) {
	$href = archive_url( $show ? 'exhibitions' : 'new-year' );
	if ( $href ) {
		echo '<a class="ka-back" href="' . esc_url( $href ) . '">' . arrow( true ) . esc_html( settings()[ $show ? 'exhibitions' : 'issues' ] ) . '</a>';
	}
}

function print_cover( $item ) {
	$img = image( $item['cover'], 'medium_large' );
	if ( $img ) {
		echo '<img src="' . esc_url( $img ) . '" alt="" loading="lazy" decoding="async">';
	}
}

function entry( $id, $item, $preview ) {
	$single = 'story' === $item['kind'];
	$link = $single ? add_query_arg( 'via', 'archive', get_permalink( $id ) ) : ( $preview ? preview_link( $id ) : get_permalink( $id ) );
	?>
	<li id="ka-item-<?php echo (int) $id; ?>">
		<a class="ka-entry" href="<?php echo esc_url( $link ); ?>">
			<span class="ka-print"><?php print_cover( $item ); ?></span>
			<span class="ka-label">
				<span class="ka-name"><?php echo esc_html( title( $id, $item ) ); ?></span>
				<span class="ka-date"><?php echo esc_html( dates( $item ) ); ?></span>
				<?php if ( 'show' !== $item['kind'] ) : ?>
					<span class="ka-format"><?php echo esc_html( $single ? __( 'Story', 'kilka-archive' ) : __( 'Collection', 'kilka-archive' ) ); ?></span>
				<?php endif; ?>
			</span>
		</a>
		<?php if ( $single ) { file_link( $item ); } ?>
	</li>
	<?php
}

function overview( $entry_id ) {
	$s = settings();
	$sections = array_filter( catalogue( $entry_id ) );
	?>
	<h1><?php the_title(); ?></h1>
	<?php if ( get_post_field( 'post_content', get_the_ID() ) ) : ?>
		<div class="ka-note"><?php the_content(); ?></div>
	<?php endif; ?>
	<?php if ( ! $sections ) : ?>
		<p class="ka-note"><?php echo esc_html( __( 'No entries yet.', 'kilka-archive' ) ); ?></p>
	<?php elseif ( count( $sections ) > 1 ) : ?>
		<nav class="ka-jumps" aria-label="<?php echo esc_attr( __( 'Archive sections', 'kilka-archive' ) ); ?>">
			<?php foreach ( array_keys( $sections ) as $key ) : ?>
				<a href="#<?php echo 'issues' === $key ? 'new-year' : 'exhibitions'; ?>"><?php echo esc_html( $s[ $key ] ); ?></a>
			<?php endforeach; ?>
		</nav>
	<?php endif; ?>
	<?php foreach ( $sections as $key => $entries ) : ?>
		<?php $anchor = 'issues' === $key ? 'new-year' : 'exhibitions'; ?>
		<section aria-labelledby="<?php echo esc_attr( $anchor ); ?>">
			<h2><span id="<?php echo esc_attr( $anchor ); ?>" tabindex="-1"><?php echo esc_html( $s[ $key ] ); ?></span></h2>
			<ul class="ka-works ka-<?php echo esc_attr( $key ); ?>">
				<?php foreach ( $entries as $id => $item ) { entry( $id, $item, $id === $entry_id ); } ?>
			</ul>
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
					<h2><span id="contents" tabindex="-1"><?php echo esc_html( __( 'Contents', 'kilka-archive' ) ); ?></span></h2>
					<ol>
						<?php foreach ( contents( $item ) as $story ) : ?>
							<li><a href="<?php echo esc_url( wp_get_post_parent_id( $story ) === $id ? get_permalink( $story ) : add_query_arg( 'ka_issue', $id, get_permalink( $story ) ) ); ?>"><?php echo esc_html( get_the_title( $story ) ); ?><?php echo arrow(); ?></a></li>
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

$view = get_query_var( 'kilka_archive_view' );
get_header();
?>
<main id="content" tabindex="-1" class="ka-main" <?php if ( 'ru' === settings()['language'] ) { echo 'lang="ru"'; } ?>>
	<?php if ( $view['preview'] ) : ?>
		<p class="ka-preview"><?php echo esc_html( __( 'Private preview', 'kilka-archive' ) ); ?> · <a href="<?php echo esc_url( editor_url( 'edit', $view['entry_id'] ?: $view['id'] ) ); ?>"><?php echo esc_html( __( 'Edit', 'kilka-archive' ) ); ?></a></p>
	<?php endif; ?>
	<?php
	while ( have_posts() ) {
		the_post();
		if ( $view['index'] ) {
			overview( $view['entry_id'] );
		} else {
			detail( $view['id'], $view['item'] );
		}
	}
	?>
</main>
<?php get_footer();
