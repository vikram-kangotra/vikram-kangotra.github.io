import styles from '@/styles/editorial.module.css';

const photo = {
  stem: 'server-racks',
  widths: [480, 960, 1280],
  width: 1280,
  height: 853,
  alt: 'A row of open server racks in a data center with a raised tile floor.',
  title: 'Server racks in a data center',
  photographer: 'Carl Lender',
  source: 'https://commons.wikimedia.org/wiki/File:Datacenter_Server_Racks_(22370909788).jpg',
};

export default function ServerPhoto({
  priority = false,
  sizes = '(max-width: 700px) 100vw, 760px',
}) {
  const asset = (width) => `/assets/photography/${photo.stem}-${width}.webp`;
  return (
    <figure className={styles.serverPhoto}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={asset(photo.width)}
        srcSet={photo.widths.map((width) => `${asset(width)} ${width}w`).join(', ')}
        sizes={sizes}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
      />
      <figcaption>
        {photo.title}. Photo by <a href={photo.source}>{photo.photographer}</a>
        {' · '}
        <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>.
      </figcaption>
    </figure>
  );
}
