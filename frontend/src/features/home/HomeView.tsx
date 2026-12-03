import styles from './home.module.css'

type ModuleLink = { id: string; label: string; description: string }

export function HomeView({ modules }: { modules: readonly ModuleLink[] }) {
  return (
    <>
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.intro}>
          <h1 id="home-title">数学分析<span>学习工作台</span></h1>
          <p>绘制函数图像，查阅章节定理，复习错题。</p>
          <div className={styles.actions}>
            <a className={styles.primaryAction} href="#plot">
              开始绘图 <span aria-hidden="true">↗</span>
            </a>
            <a className={styles.secondaryAction} href="#knowledge">浏览知识导航</a>
          </div>
        </div>
      </section>
      <section className={styles.tools} aria-labelledby="home-tools-title">
        <h2 id="home-tools-title">学习工具</h2>
        <div className={styles.moduleList}>
          {modules.map(({ id, label, description }) => (
            <a className={styles.moduleLink} key={id} href={`#${id}`}>
              <h3>{label}</h3>
              <span className={styles.moduleArrow} aria-hidden="true">↗</span>
              <p>{description}</p>
            </a>
          ))}
        </div>
      </section>
    </>
  )
}
