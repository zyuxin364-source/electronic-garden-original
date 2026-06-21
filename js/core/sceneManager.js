export class SceneManager {
  constructor(env,scenes){this.env=env;this.scenes=scenes;this.current=null;}
  set(id){this.current?.exit?.();this.current=this.scenes[id];this.current?.enter?.();}
  update(dt,e){this.current?.update?.(dt,e);}
  render(){this.current?.render?.();}
  resize(){this.current?.resize?.();}
}
