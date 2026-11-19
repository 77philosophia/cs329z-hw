import type { ReactNode } from 'react'
import MockBadge from '../components/common/MockBadge'
import PageHeader from '../components/common/PageHeader'
import Panel from '../components/common/Panel'
import { SEED_RECIPES, WELD_TYPE_LABEL } from '../mock/seed'

export default function RecipesPage() {
  return (
    <div>
      <PageHeader
        title="工艺配方库"
        en="Welding Recipes"
        description="按材质 / 板厚 / 焊缝类型 / 质量要求 / 设备能力匹配的焊接工艺配方。手动切换兼容配方功能将于后续阶段接入。"
      />

      <div className="mb-4 flex items-center gap-2 rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-status-warn">
        <MockBadge text="示例参数" />
        <span>本库中所有焊接参数均为演示用示例值，未经量产工艺验证，不可用于实际生产。</span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {SEED_RECIPES.map(recipe => (
          <Panel
            key={recipe.recipeId}
            title={recipe.recipeId}
            en={`${recipe.version} · ${recipe.process}`}
            actions={<MockBadge text="Mock" />}
          >
            <div className="flex flex-wrap gap-1.5">
              <Tag>{recipe.material}</Tag>
              <Tag>{recipe.thicknessMm} mm</Tag>
              <Tag>{WELD_TYPE_LABEL[recipe.weldType]}</Tag>
              <Tag>{recipe.process}</Tag>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-xs md:grid-cols-3">
              <Param k="焊接电流" v={`${recipe.params.weldingCurrentA} A`} />
              <Param k="电弧电压" v={`${recipe.params.weldingVoltageV} V`} />
              <Param k="焊接速度" v={`${recipe.params.travelSpeedCmMin} cm/min`} />
              <Param k="送丝速度" v={`${recipe.params.wireFeedSpeedMMin} m/min`} />
              <Param k="保护气体流量" v={`${recipe.params.gasFlowLMin} L/min`} />
              <Param k="TCP 姿态约束" v={recipe.params.tcpOrientationConstraint} wide />
            </dl>

            <p className="mt-3 border-t border-line pt-2 text-[11px] leading-4 text-graphite-500">
              <span className="font-medium text-graphite-600">兼容性说明：</span>{recipe.compatibilityNote}
            </p>
          </Panel>
        ))}
      </div>
    </div>
  )
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-sm border border-line bg-workspace px-1.5 py-0.5 text-[10px] font-medium text-graphite-600">
      {children}
    </span>
  )
}

function Param({ k, v, wide }: { k: string; v: string; wide?: boolean }) {
  return (
    <div className={wide ? 'col-span-2 md:col-span-3' : ''}>
      <dt className="text-[10px] text-graphite-400">{k}</dt>
      <dd className="tnum font-medium text-graphite-700">{v}</dd>
    </div>
  )
}
